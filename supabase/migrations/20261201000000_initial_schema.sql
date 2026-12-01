-- ============================================================
-- MONSSIF CLASSROOM — Initial schema, RLS, storage & security
-- ============================================================
-- Roles: admin | teacher | student
-- Auth: Supabase Auth with synthetic email  <username>@classroom.local
-- ============================================================

-- ---------- Extensions ----------
create extension if not exists pgcrypto;

-- ---------- Enums ----------
do $$
begin
  create type public.user_role as enum ('admin', 'teacher', 'student');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.submission_status as enum ('submitted', 'reviewed', 'late');
exception when duplicate_object then null;
end $$;

-- ---------- Tables ----------

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  role public.user_role not null default 'student',
  class_id uuid references public.classes(id) on delete set null,
  is_active boolean not null default true,
  must_change_password boolean not null default true,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes(id) on delete cascade,
  title text not null,
  description text,
  deadline timestamptz,
  max_file_size_mb integer not null default 50 check (max_file_size_mb > 0 and max_file_size_mb <= 500),
  allowed_extensions text[] not null default array['pdf','ppt','pptx','doc','docx','txt','jpg','jpeg','png','webp','gif','mp4','mov'],
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status public.submission_status not null default 'submitted',
  grade numeric(5,2) check (grade is null or (grade >= 0 and grade <= 20)),
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

create table if not exists public.submission_files (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  file_size bigint not null default 0 check (file_size >= 0),
  mime_type text,
  file_extension text,
  uploaded_at timestamptz not null default now()
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references public.submissions(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  comment text,
  grade numeric(5,2) check (grade is null or (grade >= 0 and grade <= 20)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- ---------- Indexes ----------
create index if not exists idx_profiles_class on public.profiles(class_id);
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_assignments_class on public.assignments(class_id);
create index if not exists idx_submissions_student on public.submissions(student_id);
create index if not exists idx_submissions_assignment on public.submissions(assignment_id);
create index if not exists idx_submission_files_submission on public.submission_files(submission_id);
create index if not exists idx_audit_logs_actor on public.audit_logs(actor_id);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

-- ---------- Helper functions (security definer to avoid RLS recursion) ----------

create or replace function public.current_user_role()
returns text
language sql
security definer
stable
set search_path = public
as $$
  select role::text from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_class_id()
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select class_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.is_teacher()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(public.current_user_role() = 'teacher', false);
$$;

create or replace function public.is_admin_or_teacher()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('admin', 'teacher'), false);
$$;

-- Username -> synthetic email lookup for login (callable by anon).
-- Only returns an email for active accounts.
create or replace function public.resolve_username_email(p_username text)
returns text
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_email text;
begin
  if p_username is null or trim(p_username) = '' then
    return null;
  end if;
  select u.email into v_email
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(p.username) = lower(trim(p_username))
    and p.is_active = true;
  return v_email;
end;
$$;

-- ---------- Triggers ----------

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_classes_updated on public.classes;
create trigger trg_classes_updated
  before update on public.classes
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_assignments_updated on public.assignments;
create trigger trg_assignments_updated
  before update on public.assignments
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_submissions_updated on public.submissions;
create trigger trg_submissions_updated
  before update on public.submissions
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_feedback_updated on public.feedback;
create trigger trg_feedback_updated
  before update on public.feedback
  for each row execute function public.handle_updated_at();

-- Prevent privilege escalation: only admins may change role / class_id / is_active.
create or replace function public.prevent_privilege_escalation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if public.current_user_role() <> 'admin' then
    if new.role is distinct from old.role
       or new.class_id is distinct from old.class_id
       or new.is_active is distinct from old.is_active
       or new.username is distinct from old.username then
      raise exception 'Action non autorisée : seuls les administrateurs peuvent modifier les rôles ou les accès.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_privilege_escalation on public.profiles;
create trigger trg_prevent_privilege_escalation
  before update on public.profiles
  for each row execute function public.prevent_privilege_escalation();

-- Enforce submission deadline for students (teachers/admins bypass).
create or replace function public.enforce_submission_deadline()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_deadline timestamptz;
  v_active boolean;
begin
  if public.is_admin_or_teacher() then
    return new;
  end if;
  select deadline, is_active into v_deadline, v_active
  from public.assignments where id = new.assignment_id;
  if v_active is false then
    raise exception 'Cet exposé n''accepte plus de soumissions.';
  end if;
  if v_deadline is not null and now() > v_deadline then
    raise exception 'La date limite de soumission est dépassée.';
  end if;
  -- Mark late submissions automatically
  if v_deadline is not null and new.submitted_at > v_deadline then
    new.status := 'late';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_enforce_submission_deadline on public.submissions;
create trigger trg_enforce_submission_deadline
  before insert or update on public.submissions
  for each row execute function public.enforce_submission_deadline();

-- ---------- Row Level Security ----------

alter table public.classes enable row level security;
alter table public.profiles enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.submission_files enable row level security;
alter table public.feedback enable row level security;
alter table public.audit_logs enable row level security;
alter table public.app_settings enable row level security;

-- classes
drop policy if exists "classes_select_auth" on public.classes;
create policy "classes_select_auth" on public.classes
  for select to authenticated using (true);

drop policy if exists "classes_admin_write" on public.classes;
create policy "classes_admin_write" on public.classes
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin_or_teacher());

drop policy if exists "profiles_admin_insert" on public.profiles;
create policy "profiles_admin_insert" on public.profiles
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_admin_delete" on public.profiles;
create policy "profiles_admin_delete" on public.profiles
  for delete to authenticated
  using (public.is_admin());

-- assignments
drop policy if exists "assignments_select" on public.assignments;
create policy "assignments_select" on public.assignments
  for select to authenticated
  using (
    public.is_admin_or_teacher()
    or class_id = public.current_user_class_id()
  );

drop policy if exists "assignments_teacher_insert" on public.assignments;
create policy "assignments_teacher_insert" on public.assignments
  for insert to authenticated
  with check (public.is_admin_or_teacher());

drop policy if exists "assignments_teacher_update" on public.assignments;
create policy "assignments_teacher_update" on public.assignments
  for update to authenticated
  using (public.is_admin_or_teacher())
  with check (public.is_admin_or_teacher());

drop policy if exists "assignments_teacher_delete" on public.assignments;
create policy "assignments_teacher_delete" on public.assignments
  for delete to authenticated
  using (public.is_admin_or_teacher());

-- submissions
drop policy if exists "submissions_select" on public.submissions;
create policy "submissions_select" on public.submissions
  for select to authenticated
  using (
    student_id = auth.uid()
    or public.is_admin_or_teacher()
  );

drop policy if exists "submissions_student_insert" on public.submissions;
create policy "submissions_student_insert" on public.submissions
  for insert to authenticated
  with check (
    student_id = auth.uid()
    or public.is_admin_or_teacher()
  );

drop policy if exists "submissions_update" on public.submissions;
create policy "submissions_update" on public.submissions
  for update to authenticated
  using (
    student_id = auth.uid()
    or public.is_admin_or_teacher()
  )
  with check (
    student_id = auth.uid()
    or public.is_admin_or_teacher()
  );

drop policy if exists "submissions_delete" on public.submissions;
create policy "submissions_delete" on public.submissions
  for delete to authenticated
  using (
    student_id = auth.uid()
    or public.is_admin()
  );

-- submission_files
drop policy if exists "submission_files_select" on public.submission_files;
create policy "submission_files_select" on public.submission_files
  for select to authenticated
  using (
    exists (
      select 1 from public.submissions s
      where s.id = submission_files.submission_id
        and (s.student_id = auth.uid() or public.is_admin_or_teacher())
    )
  );

drop policy if exists "submission_files_insert" on public.submission_files;
create policy "submission_files_insert" on public.submission_files
  for insert to authenticated
  with check (
    exists (
      select 1 from public.submissions s
      where s.id = submission_files.submission_id
        and (s.student_id = auth.uid() or public.is_admin_or_teacher())
    )
  );

drop policy if exists "submission_files_update" on public.submission_files;
create policy "submission_files_update" on public.submission_files
  for update to authenticated
  using (
    exists (
      select 1 from public.submissions s
      where s.id = submission_files.submission_id
        and (s.student_id = auth.uid() or public.is_admin_or_teacher())
    )
  )
  with check (
    exists (
      select 1 from public.submissions s
      where s.id = submission_files.submission_id
        and (s.student_id = auth.uid() or public.is_admin_or_teacher())
    )
  );

drop policy if exists "submission_files_delete" on public.submission_files;
create policy "submission_files_delete" on public.submission_files
  for delete to authenticated
  using (
    exists (
      select 1 from public.submissions s
      where s.id = submission_files.submission_id
        and (s.student_id = auth.uid() or public.is_admin())
    )
  );

-- feedback
drop policy if exists "feedback_select" on public.feedback;
create policy "feedback_select" on public.feedback
  for select to authenticated
  using (
    public.is_admin_or_teacher()
    or exists (
      select 1 from public.submissions s
      where s.id = feedback.submission_id and s.student_id = auth.uid()
    )
  );

drop policy if exists "feedback_teacher_write" on public.feedback;
create policy "feedback_teacher_write" on public.feedback
  for all to authenticated
  using (public.is_admin_or_teacher())
  with check (public.is_admin_or_teacher());

-- audit_logs (admin read only; writes via service role / edge functions)
drop policy if exists "audit_logs_admin_select" on public.audit_logs;
create policy "audit_logs_admin_select" on public.audit_logs
  for select to authenticated
  using (public.is_admin());

-- app_settings
drop policy if exists "app_settings_select" on public.app_settings;
create policy "app_settings_select" on public.app_settings
  for select to authenticated
  using (true);

drop policy if exists "app_settings_admin_write" on public.app_settings;
create policy "app_settings_admin_write" on public.app_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------- Storage: private bucket "submissions" ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'submissions',
  'submissions',
  false,
  209715200,
  array[
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/quicktime'
  ]
)
on conflict (id) do update set
  public = false,
  file_size_limit = 209715200;

-- Storage policies (private: signed URLs only)
drop policy if exists "storage_upload_own" on storage.objects;
create policy "storage_upload_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "storage_select_own_or_staff" on storage.objects;
create policy "storage_select_own_or_staff" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'submissions'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin_or_teacher()
    )
  );

drop policy if exists "storage_update_own" on storage.objects;
create policy "storage_update_own" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'submissions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "storage_delete_own_or_admin" on storage.objects;
create policy "storage_delete_own_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'submissions'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- ---------- Seed: default class + settings ----------
insert into public.classes (id, name, description)
values ('00000000-0000-0000-0000-000000000001', 'Classe Monssif — Année scolaire 2025-2026', 'Classe unique de la plateforme Monssif Classroom.')
on conflict (id) do nothing;

insert into public.app_settings (key, value) values
  ('max_file_size_mb', '50'::jsonb),
  ('allowed_extensions', '["pdf","ppt","pptx","doc","docx","txt","jpg","jpeg","png","webp","gif","mp4","mov"]'::jsonb),
  ('upload_enabled', 'true'::jsonb),
  ('class_name', '"Monssif Classroom"'::jsonb)
on conflict (key) do nothing;
