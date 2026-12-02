// ============================================================
// MONSSIF CLASSROOM — admin-users Edge Function
// Secure, admin-only user management (service-role server side).
// Actions: create_user | create_users_bulk | reset_password |
//          set_active | delete_user | update_profile
// ============================================================
// deno-lint-ignore-file no-explicit-any
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const EMAIL_DOMAIN = 'classroom.local';
const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
const VALID_ROLES = ['admin', 'teacher', 'student'];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join('') + '!';
}

function syntheticEmail(username: string): string {
  return `${username.toLowerCase()}@${EMAIL_DOMAIN}`;
}

async function audit(
  service: any,
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  details: Record<string, unknown>,
) {
  try {
    await service.from('audit_logs').insert({
      actor_id: actorId,
      action,
      target_type: targetType,
      target_id: targetId,
      details,
    });
  } catch (e) {
    // Audit failure must never mask a successful user creation.
    console.error('audit log insert failed:', e);
  }
}

async function verifyAdmin(req: Request, service: any): Promise<{ userId: string } | { error: Response }> {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return { error: json({ error: 'En-tête Authorization manquant.' }, 401) };

  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) return { error: json({ error: 'Session invalide.' }, 401) };

  const { data: profile } = await service
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();
  if (!profile || profile.role !== 'admin') {
    return { error: json({ error: 'Accès réservé aux administrateurs.' }, 403) };
  }
  return { userId: user.id };
}

async function createSingleUser(
  service: any,
  actorId: string,
  input: { username?: string; display_name?: string; role?: string; class_id?: string | null; temp_password?: string },
) {
  const username = (input.username ?? '').trim().toLowerCase();
  const displayName = (input.display_name ?? '').trim();
  const role = input.role ?? 'student';
  const classId = input.class_id ?? null;

  if (!USERNAME_RE.test(username)) {
    return { error: 'Nom d’utilisateur invalide (3-30 caractères : lettres, chiffres, . _ -).' };
  }
  if (!displayName) return { error: 'Le nom affiché est requis.' };
  if (!VALID_ROLES.includes(role)) return { error: 'Rôle invalide.' };
  if (classId) {
    const { data: cls } = await service.from('classes').select('id').eq('id', classId).single();
    if (!cls) return { error: 'Classe introuvable.' };
  }

  const { data: existing, error: checkError } = await service.from('profiles').select('id').eq('username', username).maybeSingle();
  if (checkError) return { error: 'Impossible de vérifier l’unicité de l’identifiant. Réessayez.' };
  if (existing) return { error: 'Ce nom d’utilisateur est déjà utilisé.' };

  const tempPassword = input.temp_password?.trim() || generateTempPassword();
  if (tempPassword.length < 8) return { error: 'Le mot de passe temporaire doit contenir au moins 8 caractères.' };

  let authUserId: string | null = null;
  try {
    const { data: created, error: createError } = await service.auth.admin.createUser({
      email: syntheticEmail(username),
      password: tempPassword,
      email_confirm: true,
      user_metadata: { username, display_name: displayName },
    });
    if (createError || !created?.user) {
      // Handle "email already registered" — possible orphaned auth user from a prior partial failure.
      if (createError?.message?.includes('already registered') || createError?.message?.includes('déjà enregistré')) {
        try {
          const { data: users } = await service.auth.admin.listUsers();
          const orphan = users?.users?.find((u: any) => u.email === syntheticEmail(username));
          if (orphan) {
            await service.auth.admin.deleteUser(orphan.id);
            // Retry creation once after cleanup.
            const { data: created2, error: createError2 } = await service.auth.admin.createUser({
              email: syntheticEmail(username),
              password: tempPassword,
              email_confirm: true,
              user_metadata: { username, display_name: displayName },
            });
            if (createError2 || !created2?.user) {
              return { error: createError2?.message ?? 'Impossible de créer le compte.' };
            }
            authUserId = created2.user.id;
          } else {
            return { error: 'Ce compte existe déjà mais est incomplet. Contactez l’administrateur.' };
          }
        } catch {
          return { error: 'Ce compte existe déjà mais est incomplet. Contactez l’administrateur.' };
        }
      } else {
        return { error: createError?.message ?? 'Impossible de créer le compte.' };
      }
    } else {
      authUserId = created.user.id;
    }

    const { error: profileError } = await service.from('profiles').insert({
      id: (created?.user ?? { id: authUserId }).id,
      username,
      display_name: displayName,
      role,
      class_id: classId,
      is_active: true,
      must_change_password: true,
    });
    if (profileError) {
      await service.auth.admin.deleteUser(authUserId!).catch(() => {});
      return { error: `Profil non créé : ${profileError.message}` };
    }

    // Audit failure must not mask a successful creation.
    await audit(service, actorId, 'user.create', 'profile', authUserId!, { username, role }).catch(() => {});

    return {
      user: { id: authUserId!, username, display_name: displayName, role, class_id: classId },
      temp_password: tempPassword,
    };
  } catch (e) {
    // Cleanup: if we created an auth user but something failed downstream, delete it.
    if (authUserId) {
      await service.auth.admin.deleteUser(authUserId).catch(() => {});
    }
    return { error: 'Erreur lors de la création du compte. Réessayez.' };
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Méthode non autorisée.' }, 405);

  const service = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );

  const auth = await verifyAdmin(req, service);
  if ('error' in auth) return auth.error;
  const actorId = auth.userId;

  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Corps JSON invalide.' }, 400);
  }

  const action = body?.action;
  try {
    if (action === 'create_user') {
      const result = await createSingleUser(service, actorId, body);
      if ('error' in result) return json({ error: result.error }, 400);
      return json(result);
    }

    if (action === 'create_users_bulk') {
      const users = Array.isArray(body.users) ? body.users : [];
      if (users.length === 0 || users.length > 100) {
        return json({ error: 'Liste d’utilisateurs invalide (1 à 100 lignes).' }, 400);
      }
      const created: unknown[] = [];
      const errors: { username: string; error: string }[] = [];
      for (const u of users) {
        const result = await createSingleUser(service, actorId, u);
        if ('error' in result) errors.push({ username: String(u?.username ?? '?'), error: result.error });
        else created.push(result);
      }
      await audit(service, actorId, 'user.bulk_create', 'profile', 'bulk', {
        created: created.length,
        failed: errors.length,
      });
      return json({ created, errors });
    }

    if (action === 'reset_password') {
      const userId = String(body.user_id ?? '');
      const tempPassword = String(body.temp_password ?? '').trim() || generateTempPassword();
      if (!userId) return json({ error: 'user_id requis.' }, 400);
      if (tempPassword.length < 8) return json({ error: 'Mot de passe trop court (8 caractères min).' }, 400);
      const { error } = await service.auth.admin.updateUserById(userId, { password: tempPassword });
      if (error) return json({ error: error.message }, 400);
      await service.from('profiles').update({ must_change_password: true }).eq('id', userId);
      await audit(service, actorId, 'user.reset_password', 'profile', userId, {});
      return json({ temp_password: tempPassword });
    }

    if (action === 'set_active') {
      const userId = String(body.user_id ?? '');
      const isActive = body.is_active === true;
      if (!userId) return json({ error: 'user_id requis.' }, 400);
      if (userId === actorId) return json({ error: 'Vous ne pouvez pas désactiver votre propre compte.' }, 400);
      const { error: profileError } = await service.from('profiles').update({ is_active: isActive }).eq('id', userId);
      if (profileError) return json({ error: profileError.message }, 400);
      const { error: banError } = await service.auth.admin.updateUserById(userId, {
        ban_duration: isActive ? 'none' : '876000h',
      });
      if (banError) return json({ error: banError.message }, 400);
      await audit(service, actorId, isActive ? 'user.reactivate' : 'user.disable', 'profile', userId, {});
      return json({ ok: true });
    }

    if (action === 'update_profile') {
      const userId = String(body.user_id ?? '');
      if (!userId) return json({ error: 'user_id requis.' }, 400);
      const patch: Record<string, unknown> = {};
      if (body.display_name !== undefined) {
        const name = String(body.display_name).trim();
        if (!name) return json({ error: 'Nom affiché invalide.' }, 400);
        patch.display_name = name;
      }
      if (body.role !== undefined) {
        if (!VALID_ROLES.includes(String(body.role))) return json({ error: 'Rôle invalide.' }, 400);
        patch.role = String(body.role);
      }
      if (body.class_id !== undefined) patch.class_id = body.class_id || null;
      if (Object.keys(patch).length === 0) return json({ error: 'Aucune modification.' }, 400);
      const { error } = await service.from('profiles').update(patch).eq('id', userId);
      if (error) return json({ error: error.message }, 400);
      await audit(service, actorId, 'user.update', 'profile', userId, patch);
      return json({ ok: true });
    }

    if (action === 'delete_user') {
      const userId = String(body.user_id ?? '');
      if (!userId) return json({ error: 'user_id requis.' }, 400);
      if (userId === actorId) return json({ error: 'Vous ne pouvez pas supprimer votre propre compte.' }, 400);
      const { data: target } = await service.from('profiles').select('username').eq('id', userId).single();
      const { error } = await service.auth.admin.deleteUser(userId);
      if (error) return json({ error: error.message }, 400);
      await audit(service, actorId, 'user.delete', 'profile', userId, { username: target?.username ?? null });
      return json({ ok: true });
    }

    return json({ error: 'Action inconnue.' }, 400);
  } catch (e) {
    console.error('admin-users error:', e);
    return json({ error: 'Erreur interne du serveur.' }, 500);
  }
});
