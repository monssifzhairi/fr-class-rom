// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  SUPABASE_URL: 'https://projet.supabase.co',
  SUPABASE_ANON_KEY: 'anon-key',
  supabase: {
    auth: {
      getSession: vi.fn(async () => ({ data: { session: { access_token: 'jeton-admin' } } })),
    },
  },
}));

import {
  callAdminFunction,
  describeAdminHttpError,
  ADMIN_NETWORK_ERROR_MESSAGE,
  ADMIN_SERVICE_UNAVAILABLE_MESSAGE,
} from '../lib/adminUsers';

describe('callAdminFunction', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls the exact admin-users endpoint with the admin JWT', async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ user: { id: '1', username: 'eleve.test', display_name: 'Test', role: 'student' }, temp_password: 'x' }), { status: 200 }),
    );

    const body = await callAdminFunction('create_user', { username: 'eleve.test' });

    expect(body.user?.username).toBe('eleve.test');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://projet.supabase.co/functions/v1/admin-users');
    expect(init?.method).toBe('POST');
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer jeton-admin');
    expect(headers.apikey).toBe('anon-key');
  });

  it('never exposes the raw browser "Failed to fetch" error', async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(callAdminFunction('create_user', {})).rejects.toThrow(ADMIN_NETWORK_ERROR_MESSAGE);
    await expect(callAdminFunction('create_user', {})).rejects.not.toThrow('Failed to fetch');
  });

  it('surfaces the French HTTP error returned by the function', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ error: 'Ce nom d’utilisateur est déjà utilisé.' }), { status: 400 }),
    );

    await expect(callAdminFunction('create_user', {})).rejects.toThrow('Ce nom d’utilisateur est déjà utilisé.');
  });

  it('maps a platform BOOT_ERROR / 503 to a clear unavailable message', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ code: 'BOOT_ERROR', message: 'Function failed to start' }), { status: 503 }),
    );

    await expect(callAdminFunction('create_user', {})).rejects.toThrow(ADMIN_SERVICE_UNAVAILABLE_MESSAGE);
    expect(describeAdminHttpError(503, { code: 'BOOT_ERROR' })).toBe(ADMIN_SERVICE_UNAVAILABLE_MESSAGE);
  });
});
