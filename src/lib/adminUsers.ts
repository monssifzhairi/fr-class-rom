import { supabase, isSupabaseConfigured, SUPABASE_URL, SUPABASE_ANON_KEY } from './supabase';

export interface AdminFunctionBody {
  error?: string;
  code?: string;
  user?: { id: string; username: string; display_name: string; role: string };
  temp_password?: string;
  created?: { user: { username: string; display_name: string }; temp_password: string }[];
  errors?: { username: string; error: string }[];
  warning?: string;
  ok?: boolean;
}

/** Message shown when fetch itself rejects (network failure or blocked CORS preflight). */
export const ADMIN_NETWORK_ERROR_MESSAGE =
  'Impossible de contacter le service de gestion des comptes. Vérifiez votre connexion internet, puis réessayez. Si le problème persiste, le service est peut-être indisponible : contactez l’administrateur.';

/** Message shown when the Edge Function platform answers that the worker could not start. */
export const ADMIN_SERVICE_UNAVAILABLE_MESSAGE =
  'Le service de gestion des comptes est momentanément indisponible. Réessayez dans quelques instants ; si le problème persiste, contactez l’administrateur.';

export const ADMIN_SESSION_EXPIRED_MESSAGE =
  'Votre session a expiré. Reconnectez-vous, puis réessayez.';

export const ADMIN_NOT_CONFIGURED_MESSAGE =
  'La configuration Supabase est manquante. Contactez l’administrateur.';

/**
 * Translate a failed admin-users call into a clear French message.
 * Distinguishes an HTTP error returned by the Edge Function (its JSON
 * `error` is already in French) from a platform/boot failure.
 */
export function describeAdminHttpError(status: number, body: AdminFunctionBody): string {
  if (body.error) return body.error;
  if (status === 503 || body.code === 'BOOT_ERROR') return ADMIN_SERVICE_UNAVAILABLE_MESSAGE;
  if (status === 401 || status === 403) return ADMIN_SESSION_EXPIRED_MESSAGE;
  return `Le service de gestion des comptes a renvoyé une erreur (${status}). Réessayez ou contactez l’administrateur.`;
}

/**
 * Call the admin-users Edge Function (admin-only user management).
 * Throws an Error whose message is always a clear French sentence —
 * never the browser's raw "Failed to fetch".
 */
export async function callAdminFunction(
  action: string,
  payload: Record<string, unknown>,
): Promise<AdminFunctionBody> {
  if (!isSupabaseConfigured || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error(ADMIN_NOT_CONFIGURED_MESSAGE);
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    throw new Error(ADMIN_SESSION_EXPIRED_MESSAGE);
  }

  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/functions/v1/admin-users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ action, ...payload }),
    });
  } catch {
    // TypeError: Failed to fetch — network down, DNS/TLS failure, or the
    // CORS preflight was rejected before the request reached the function.
    throw new Error(ADMIN_NETWORK_ERROR_MESSAGE);
  }

  const body = (await response.json().catch(() => ({}))) as AdminFunctionBody;
  if (!response.ok) {
    throw new Error(describeAdminHttpError(response.status, body));
  }
  return body;
}
