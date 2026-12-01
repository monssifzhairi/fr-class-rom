import { supabase, STORAGE_BUCKET } from './supabase';

/**
 * Upload a file to Supabase Storage with real progress reporting.
 * Uses XMLHttpRequest against the Storage REST endpoint so progress
 * events are accurate (supabase-js upload has no progress callback).
 */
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
        resolve({ error: null });
      } else {
        let message = `Échec de l’envoi (${xhr.status}).`;
        try {
          const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string };
          message = parsed.message ?? parsed.error ?? message;
        } catch {
          /* keep default message */
        }
        resolve({ error: message });
      }
    };
    xhr.onerror = () => resolve({ error: 'Erreur réseau pendant l’envoi. Vérifiez votre connexion.' });
    xhr.ontimeout = () => resolve({ error: 'Délai d’envoi dépassé. Réessayez.' });
    xhr.timeout = 10 * 60 * 1000; // 10 min for large videos
    xhr.send(file);
  });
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
