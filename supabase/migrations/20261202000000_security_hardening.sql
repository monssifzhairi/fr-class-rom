-- ============================================================
-- MONSSIF CLASSROOM — Security hardening (à appliquer après revue)
-- ============================================================
-- Objectifs :
--   1. Un élève ne peut plus modifier note, statut ou date d'une soumission.
--   2. Les règles de dépôt (classe, actif, date limite, réglages globaux,
--      taille, formats) sont appliquées côté base, pas seulement dans l'UI.
--   3. Les fichiers Storage sont rattachés à une soumission appartenant à
--      l'élève ; les objets référencés par une soumission ne sont plus
--      supprimables par l'élève.
--   4. Un compte désactivé perd immédiatement ses droits RLS.
--
-- Cette migration ne modifie aucune donnée existante.
-- ============================================================

-- ---------- 1. Comptes désactivés : perte immédiate des droits ----------

create or replace function public.current_user_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role::text
  from public.profiles
  where id = auth.uid()
    and is_active = true;
$$;

create or replace function public.current_user_class_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select class_id
  from public.profiles
  where id = auth.uid()
    and is_active = true;
$$;

-- ---------- 2. Soumissions : insertion contrôlée, plus d'UPDATE élève ----------

-- Les élèves créent uniquement une soumission vierge pour eux-mêmes.
drop policy if exists "submissions_student_insert" on public.submissions;
create policy "submissions_student_insert" on public.submissions
  for insert to authenticated
  with check (
    (
      student_id = auth.uid()
      and grade is null
      and status = 'submitted'
    )
    or public.is_admin_or_teacher()
  );

-- Seuls les enseignants / admins corrigent une soumission.
drop policy if exists "submissions_update" on public.submissions;
create policy "submissions_update" on public.submissions
  for update to authenticated
  using (public.is_admin_or_teacher())
  with check (public.is_admin_or_teacher());

-- Un élève peut supprimer uniquement sa soumission vide (nettoyage après un
-- échec d'envoi). Les soumissions notées ou contenant des fichiers restent
-- protégées.
drop policy if exists "submissions_delete" on public.submissions;
create policy "submissions_delete" on public.submissions
  for delete to authenticated
  using (
    public.is_admin()
    or (
      student_id = auth.uid()
      and grade is null
      and status = 'submitted'
      and not exists (
        select 1 from public.submission_files sf where sf.submission_id = submissions.id
      )
    )
  );

-- Remplace le trigger existant : il valide aussi la classe, le réglage global
-- de dépôt et force les champs système pour les élèves.
create or replace function public.enforce_submission_deadline()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_deadline timestamptz;
  v_active boolean;
  v_class_id uuid;
  v_upload_enabled boolean;
begin
  if auth.role() = 'service_role' or public.is_admin_or_teacher() then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    raise exception 'Action non autorisée : la soumission ne peut pas être modifiée.';
  end if;

  -- Champs système : un élève ne choisit ni sa note, ni son statut, ni la date.
  new.grade := null;
  new.status := 'submitted';
  new.submitted_at := now();

  select a.deadline, a.is_active, a.class_id
    into v_deadline, v_active, v_class_id
  from public.assignments a
  where a.id = new.assignment_id;

  if v_class_id is null then
    raise exception 'Exposé introuvable.';
  end if;
  if v_class_id is distinct from public.current_user_class_id() then
    raise exception 'Action non autorisée : cet exposé appartient à une autre classe.';
  end if;
  if v_active is false then
    raise exception 'Cet exposé n''accepte plus de soumissions.';
  end if;
  if v_deadline is not null and now() > v_deadline then
    raise exception 'La date limite de soumission est dépassée.';
  end if;

  select (value #>> '{}')::boolean
    into v_upload_enabled
  from public.app_settings
  where key = 'upload_enabled';

  if v_upload_enabled is false then
    raise exception 'Les dépôts sont désactivés par l’administrateur.';
  end if;

  return new;
end;
$$;

-- ---------- 3. Fichiers de soumission : validation serveur ----------

drop policy if exists "submission_files_insert" on public.submission_files;
create policy "submission_files_insert" on public.submission_files
  for insert to authenticated
  with check (
    public.is_admin_or_teacher()
    or exists (
      select 1
      from public.submissions s
      join public.assignments a on a.id = s.assignment_id
      where s.id = submission_files.submission_id
        and s.student_id = auth.uid()
        and a.is_active = true
        and (a.deadline is null or now() <= a.deadline)
    )
  );

drop policy if exists "submission_files_update" on public.submission_files;
create policy "submission_files_update" on public.submission_files
  for update to authenticated
  using (public.is_admin_or_teacher())
  with check (public.is_admin_or_teacher());

drop policy if exists "submission_files_delete" on public.submission_files;
create policy "submission_files_delete" on public.submission_files
  for delete to authenticated
  using (public.is_admin_or_teacher());

create or replace function public.guard_submission_file_write()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_student_id uuid;
  v_class_id uuid;
  v_deadline timestamptz;
  v_active boolean;
  v_assignment_exts text[];
  v_assignment_max integer;
  v_global_exts text[];
  v_global_exts_json jsonb;
  v_global_max integer;
  v_upload_enabled boolean;
  v_effective_max integer;
begin
  if auth.role() = 'service_role' or public.is_admin_or_teacher() then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    raise exception 'Action non autorisée : le fichier ne peut pas être modifié.';
  end if;

  select s.student_id, a.class_id, a.deadline, a.is_active,
         a.allowed_extensions, a.max_file_size_mb
    into v_student_id, v_class_id, v_deadline, v_active,
         v_assignment_exts, v_assignment_max
  from public.submissions s
  join public.assignments a on a.id = s.assignment_id
  where s.id = new.submission_id;

  if v_student_id is null then
    raise exception 'Soumission introuvable.';
  end if;
  if v_student_id <> auth.uid() then
    raise exception 'Action non autorisée : cette soumission appartient à un autre élève.';
  end if;
  if v_class_id is distinct from public.current_user_class_id() then
    raise exception 'Action non autorisée : cet exposé appartient à une autre classe.';
  end if;
  if v_active is false then
    raise exception 'Cet exposé n''accepte plus de soumissions.';
  end if;
  if v_deadline is not null and now() > v_deadline then
    raise exception 'La date limite de soumission est dépassée.';
  end if;

  select (value #>> '{}')::boolean
    into v_upload_enabled
  from public.app_settings
  where key = 'upload_enabled';
  if v_upload_enabled is false then
    raise exception 'Les dépôts sont désactivés par l’administrateur.';
  end if;

  select value into v_global_exts_json
  from public.app_settings
  where key = 'allowed_extensions';
  if v_global_exts_json is not null then
    select array(select jsonb_array_elements_text(v_global_exts_json))
      into v_global_exts;
  else
    v_global_exts := v_assignment_exts;
  end if;

  if new.file_extension is null
     or not (lower(new.file_extension) = any(v_assignment_exts))
     or not (lower(new.file_extension) = any(v_global_exts)) then
    raise exception 'Format de fichier non autorisé pour cet exposé.';
  end if;

  select (value #>> '{}')::integer
    into v_global_max
  from public.app_settings
  where key = 'max_file_size_mb';

  v_effective_max := least(
    v_assignment_max,
    coalesce(v_global_max, v_assignment_max)
  );

  if new.file_size > v_effective_max * 1024 * 1024 then
    raise exception 'Fichier trop volumineux. Limite : % Mo.', v_effective_max;
  end if;

  -- Chemin attendu : <uid>/<submission_id>/<fichier>
  if new.file_path !~ ('^' || auth.uid()::text || '/' || new.submission_id::text || '/[^/]+$') then
    raise exception 'Chemin de fichier invalide.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_submission_file_write on public.submission_files;
create trigger trg_guard_submission_file_write
  before insert or update on public.submission_files
  for each row execute function public.guard_submission_file_write();

-- ---------- 4. Storage : objet rattaché à une soumission valide ----------

drop policy if exists "storage_upload_own" on storage.objects;
create policy "storage_upload_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
    and array_length(storage.foldername(name), 1) = 2
    and exists (
      select 1
      from public.submissions s
      join public.assignments a on a.id = s.assignment_id
      where s.id::text = (storage.foldername(name))[2]
        and s.student_id = auth.uid()
        and a.is_active = true
        and (a.deadline is null or now() <= a.deadline)
        and coalesce(
          (select (value #>> '{}')::boolean from public.app_settings where key = 'upload_enabled'),
          true
        )
        and lower(storage.extension(name)) = any(a.allowed_extensions)
        and lower(storage.extension(name)) = any(
          coalesce(
            (
              select array(select jsonb_array_elements_text(value))
              from public.app_settings
              where key = 'allowed_extensions'
            ),
            a.allowed_extensions
          )
        )
        and coalesce((metadata->>'size')::bigint, 0) > 0
        and (metadata->>'size')::bigint <= least(
          a.max_file_size_mb,
          coalesce(
            (select (value #>> '{}')::integer from public.app_settings where key = 'max_file_size_mb'),
            a.max_file_size_mb
          )
        ) * 1024 * 1024
    )
  );

-- Un élève peut retirer un objet orphelin (échec d'insertion en base), mais
-- pas un fichier déjà référencé par une soumission.
drop policy if exists "storage_delete_own_or_admin" on storage.objects;
create policy "storage_delete_own_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'submissions'
    and (
      public.is_admin()
      or (
        (storage.foldername(name))[1] = auth.uid()::text
        and not exists (
          select 1 from public.submission_files sf where sf.file_path = name
        )
      )
    )
  );

-- ============================================================
-- Fin de la migration de durcissement
-- ============================================================