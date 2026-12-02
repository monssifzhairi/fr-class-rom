import { supabase, STORAGE_BUCKET } from './supabase';

/**
 * Upload a file to Supabase Storage with real progress reporting.
 * Uses XMLHttpRequest against the Storage REST endpoint so progress
 * events are accurate (supabase-js upload has no progress callback).
 *
 * Résilience réseau : les envois longs (connexion lente ou instable)
 * peuvent être coupés alors que le serveur a tout de même reçu le
 * fichier, ou échouer transitoirement. En cas d'erreur réseau ou de
 * délai dépassé, on vérifie donc si l'objet existe déjà dans le bucket
 * avec la bonne taille, et on réessaie l'envoi (le chemin est unique et
 * `X-Upsert` rend la réémission sans danger) avant d'abandonner.
 */

const MAX_ATTEMPTS = 3;
const RETRY_DELAYS_MS = [1000, 3000];

type AttemptResult =
  | { kind: 'ok' }
  | { kind: 'http'; status: number; serverMessage: string | null }
  | { kind: 'network'; timedOut: boolean };

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function attemptUpload(
  url: string,
  accessToken: string,
  anonKey: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<AttemptResult> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url, true);
    xhr.setRequestHeader('Authorization', `Bearer ${accessToken}`);
    xhr.setRequestHeader('apikey', anonKey);
    xhr.setRequestHeader('X-Upsert', 'true');
    xhr.setRequestHeader('Cache-Control', '3600');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        resolve({ kind: 'ok' });
        return;
      }
      let serverMessage: string | null = null;
      try {
        const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string };
        serverMessage = parsed.message ?? parsed.error ?? null;
      } catch {
        /* keep null */
      }
      resolve({ kind: 'http', status: xhr.status, serverMessage });
    };
    xhr.onerror = () => resolve({ kind: 'network', timedOut: false });
    xhr.ontimeout = () => resolve({ kind: 'network', timedOut: true });
    xhr.timeout = 10 * 60 * 1000; // 10 min for large videos
    xhr.send(file);
  });
}

/**
 * True when the object already exists in the bucket with exactly the
 * expected size — i.e. a previous attempt reached the server even
 * though the browser never saw the success response.
 */
async function objectAlreadyUploaded(storagePath: string, expectedSize: number): Promise<boolean> {
  const segments = storagePath.split('/');
  const fileName = segments[segments.length - 1];
  const folder = segments.slice(0, -1).join('/');
  try {
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .list(folder, { search: fileName, limit: 10 });
    if (error || !data) return false;
    return data.some((entry) => {
      if (entry.name !== fileName) return false;
      const size = (entry.metadata as { size?: number } | null)?.size;
      return size === undefined || size === expectedSize;
    });
  } catch {
    return false;
  }
}

function frenchHttpError(status: number, serverMessage: string | null): string {
  if (status === 413) {
    return 'Fichier trop volumineux pour le serveur. Réduisez sa taille puis réessayez.';
  }
  if (status === 401 || status === 403) {
    return 'Session expirée ou envoi non autorisé. Reconnectez-vous puis réessayez.';
  }
  if (status === 400 && serverMessage && /mime|type/i.test(serverMessage)) {
    return 'Type de fichier refusé par le serveur. Vérifiez le format du fichier.';
  }
  if (status === 400 && serverMessage && /size|large|payload/i.test(serverMessage)) {
    return 'Fichier trop volumineux pour le serveur. Réduisez sa taille puis réessayez.';
  }
  return `Échec de l’envoi (${status}). Réessayez.`;
}

export async function uploadFileWithProgress(
  file: File,
  storagePath: string,
  onProgress: (percent: number) => void,
): Promise<{ error: string | null }> {
  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;

  if (!accessToken) return { error: 'Session expirée. Veuillez vous reconnecter.' };

  const url = `${supabaseUrl}/storage/v1/object/${STORAGE_BUCKET}/${storagePath
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;

  let lastTimedOut = false;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const result = await attemptUpload(url, accessToken, anonKey, file, onProgress);

    if (result.kind === 'ok') return { error: null };

    if (result.kind === 'http') {
      // Client errors (format, taille, autorisation) will not fix
      // themselves — except 401/403 where a retry cannot help either
      // with the same token. Fail fast with a clear French message.
      if (result.status < 500 || attempt === MAX_ATTEMPTS) {
        return { error: frenchHttpError(result.status, result.serverMessage) };
      }
      // Server error: fall through to the retry path below.
    } else {
      lastTimedOut = result.timedOut;
      // The response may have been lost after the server stored the
      // file. If the complete object is already there, the upload has
      // in fact succeeded — do not ask the user to start over.
      if (await objectAlreadyUploaded(storagePath, file.size)) {
        onProgress(100);
        return { error: null };
      }
    }

    if (attempt < MAX_ATTEMPTS) {
      onProgress(0);
      await delay(RETRY_DELAYS_MS[attempt - 1] ?? 3000);
    }
  }

  return {
    error: lastTimedOut
      ? 'Délai d’envoi dépassé malgré plusieurs tentatives. Vérifiez votre connexion puis réessayez.'
      : 'Erreur réseau pendant l’envoi malgré plusieurs tentatives. Vérifiez votre connexion puis réessayez.',
  };
}

export async function createSignedUrl(filePath: string, expiresIn = 3600): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(filePath, expiresIn);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export async function downloadFile(filePath: string, fileName: string): Promise<void> {
  const url = await createSignedUrl(filePath);
  if (!url) throw new Error('Lien de téléchargement indisponible.');
  const response = await fetch(url);
  if (!response.ok) throw new Error('Téléchargement impossible.');
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
