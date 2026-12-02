import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { uploadFileWithProgress } from '../lib/upload';

const listMock = vi.fn();

vi.mock('../lib/supabase', () => ({
  STORAGE_BUCKET: 'submissions',
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { access_token: 'token-test' } } }),
    },
    storage: {
      from: () => ({
        list: (...args: unknown[]) => listMock(...args),
      }),
    },
  },
}));

type XhrBehavior =
  | { type: 'load'; status: number; body?: string }
  | { type: 'error' }
  | { type: 'timeout' };

class FakeXHR {
  static behaviors: XhrBehavior[] = [];
  static instances: FakeXHR[] = [];

  upload: { onprogress: ((event: ProgressEvent) => void) | null } = { onprogress: null };
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  ontimeout: (() => void) | null = null;
  timeout = 0;
  status = 0;
  responseText = '';

  open(): void { /* noop */ }
  setRequestHeader(): void { /* noop */ }

  send(): void {
    FakeXHR.instances.push(this);
    const behavior = FakeXHR.behaviors.shift() ?? { type: 'load', status: 200, body: '{}' };
    queueMicrotask(() => {
      if (behavior.type === 'load') {
        this.status = (behavior as { status: number }).status;
        this.responseText = (behavior as { body?: string }).body ?? '{}';
        this.onload?.();
      } else if (behavior.type === 'error') {
        this.onerror?.();
      } else {
        this.ontimeout?.();
      }
    });
  }
}

const file = new File(['%PDF-1.4 contenu'], 'expose.pdf', { type: 'application/pdf' });
const path = 'user-1/submission-1/123_expose.pdf';

describe('uploadFileWithProgress — résilience réseau', () => {
  beforeEach(() => {
    FakeXHR.behaviors = [];
    FakeXHR.instances = [];
    listMock.mockReset();
    listMock.mockResolvedValue({ data: [], error: null });
    vi.stubGlobal('XMLHttpRequest', FakeXHR);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('réussit dès la première tentative', async () => {
    FakeXHR.behaviors = [{ type: 'load', status: 200 }];
    const result = await uploadFileWithProgress(file, path, () => {});
    expect(result.error).toBeNull();
    expect(FakeXHR.instances).toHaveLength(1);
  });

  it('considère l’envoi réussi si le serveur a bien reçu le fichier (réponse perdue)', async () => {
    FakeXHR.behaviors = [{ type: 'error' }];
    listMock.mockResolvedValue({
      data: [{ name: '123_expose.pdf', metadata: { size: file.size } }],
      error: null,
    });
    const result = await uploadFileWithProgress(file, path, () => {});
    expect(result.error).toBeNull();
    // Aucune deuxième tentative d'envoi : l'objet est déjà complet.
    expect(FakeXHR.instances).toHaveLength(1);
  });

  it('réessaie après une erreur réseau si le fichier n’est pas arrivé', async () => {
    FakeXHR.behaviors = [{ type: 'error' }, { type: 'load', status: 200 }];
    const result = await uploadFileWithProgress(file, path, () => {});
    expect(result.error).toBeNull();
    expect(FakeXHR.instances).toHaveLength(2);
  }, 15000);

  it('échoue immédiatement, en français, sur un refus 413 (trop volumineux)', async () => {
    FakeXHR.behaviors = [
      { type: 'load', status: 413, body: '{"message":"Payload too large"}' },
      { type: 'load', status: 200 },
    ];
    const result = await uploadFileWithProgress(file, path, () => {});
    expect(result.error).toContain('trop volumineux');
    expect(FakeXHR.instances).toHaveLength(1);
  });

  it('échoue immédiatement, en français, sur un type de fichier refusé (400)', async () => {
    FakeXHR.behaviors = [
      { type: 'load', status: 400, body: '{"message":"mime type not allowed"}' },
      { type: 'load', status: 200 },
    ];
    const result = await uploadFileWithProgress(file, path, () => {});
    expect(result.error).toContain('Type de fichier refusé');
    expect(FakeXHR.instances).toHaveLength(1);
  });

  it('abandonne après 3 erreurs réseau avec un message français explicite', async () => {
    FakeXHR.behaviors = [{ type: 'error' }, { type: 'error' }, { type: 'error' }];
    const result = await uploadFileWithProgress(file, path, () => {});
    expect(result.error).toContain('Erreur réseau');
    expect(result.error).toContain('plusieurs tentatives');
    expect(FakeXHR.instances).toHaveLength(3);
  }, 15000);
});
