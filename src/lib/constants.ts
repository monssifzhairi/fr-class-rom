export const ALLOWED_EXTENSIONS = [
  'pdf', 'ppt', 'pptx', 'doc', 'docx', 'txt',
  'jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4', 'mov',
] as const;

export const EXTENSION_MIME_MAP: Record<string, string[]> = {
  pdf: ['application/pdf'],
  ppt: ['application/vnd.ms-powerpoint'],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  txt: ['text/plain'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  png: ['image/png'],
  webp: ['image/webp'],
  gif: ['image/gif'],
  mp4: ['video/mp4'],
  mov: ['video/quicktime'],
};

export const DEFAULT_MAX_FILE_SIZE_MB = 50;
// The private storage bucket is provisioned with a 200 MiB per-file limit.
// Keep the application cap aligned so a setting never promises an upload the
// bucket will reject.
export const MAX_FILE_SIZE_MB_HARD_CAP = 200;

export const ROLE_LABELS: Record<string, { fr: string; ar: string }> = {
  admin: { fr: 'Administrateur', ar: 'مسؤول' },
  teacher: { fr: 'Enseignant', ar: 'أستاذ' },
  student: { fr: 'Élève', ar: 'تلميذ' },
};

export const STATUS_LABELS: Record<string, { fr: string; ar: string }> = {
  submitted: { fr: 'Rendu', ar: 'تم التسليم' },
  reviewed: { fr: 'Corrigé', ar: 'تم التصحيح' },
  late: { fr: 'En retard', ar: 'متأخر' },
  missing: { fr: 'Manquant', ar: 'مفقود' },
  pending: { fr: 'À rendre', ar: 'للإنجاز' },
};

export function getFileExtension(fileName: string): string {
  const parts = fileName.split('.');
  return parts.length > 1 ? parts[parts.length - 1].toLowerCase() : '';
}

export function validateFile(
  file: File,
  allowedExtensions: string[],
  maxSizeMb: number,
): string | null {
  const ext = getFileExtension(file.name);
  if (!ext || !allowedExtensions.includes(ext)) {
    return `Format « .${ext || 'inconnu'} » non autorisé. Formats acceptés : ${allowedExtensions.map((e) => `.${e}`).join(', ')}.`;
  }
  const allowedMimes = EXTENSION_MIME_MAP[ext] ?? [];
  // Some browsers report empty or generic MIME for office files — only reject when clearly wrong.
  if (file.type && allowedMimes.length > 0 && !allowedMimes.includes(file.type)) {
    return `Type de fichier « ${file.type} » incompatible avec l’extension .${ext}.`;
  }
  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return `Fichier trop volumineux (${formatBytes(file.size)}). Limite : ${maxSizeMb} Mo.`;
  }
  if (file.size === 0) return 'Le fichier est vide.';
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 o';
  const units = ['o', 'Ko', 'Mo', 'Go'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

export function formatDate(iso: string | null | undefined, withTime = false): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(d);
}

export function timeUntil(iso: string | null | undefined): string {
  if (!iso) return '';
  const diff = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diff);
  const days = Math.floor(abs / 86400000);
  const hours = Math.floor((abs % 86400000) / 3600000);
  const mins = Math.floor((abs % 3600000) / 60000);
  const prefix = diff >= 0 ? 'dans' : 'il y a';
  if (days > 0) return `${prefix} ${days} j`;
  if (hours > 0) return `${prefix} ${hours} h`;
  if (mins > 0) return `${prefix} ${mins} min`;
  return 'maintenant';
}

/** Convert an ISO timestamp to the local value expected by <input type="datetime-local">. */
export function toDateTimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function isOverdue(iso: string | null | undefined): boolean {
  if (!iso) return false;
  return new Date(iso).getTime() < Date.now();
}

export function safeFileName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^\.+/, '')
    .slice(0, 120) || 'fichier';
}

export function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const arr = new Uint8Array(12);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join('') + '!';
}
