import JSZip from 'jszip';
import { supabase, STORAGE_BUCKET } from './supabase';
import { safeFileName } from './constants';
import type { SubmissionFile } from './types';

export interface ZipItem {
  file: SubmissionFile;
  folderName: string;
}

/**
 * Download multiple submission files as a single ZIP archive.
 * Files are fetched through signed URLs (private bucket) and zipped client-side.
 */
export async function downloadAsZip(
  items: ZipItem[],
  zipName: string,
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  const zip = new JSZip();
  let done = 0;

  for (const item of items) {
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(item.file.file_path, 3600);
    if (error || !data?.signedUrl) {
      throw new Error(`Lien indisponible pour « ${item.file.file_name} ».`);
    }
    const response = await fetch(data.signedUrl);
    if (!response.ok) throw new Error(`Téléchargement impossible pour « ${item.file.file_name} ».`);
    const blob = await response.blob();
    const folder = zip.folder(safeFileName(item.folderName));
    folder?.file(safeFileName(item.file.file_name), blob);
    done += 1;
    onProgress?.(done, items.length);
  }

  const content = await zip.generateAsync({ type: 'blob', compression: 'STORE' });
  const objectUrl = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = zipName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
