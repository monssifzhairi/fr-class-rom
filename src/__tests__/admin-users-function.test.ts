// @vitest-environment node
/**
 * Behavioural tests for the admin-users Edge Function orphan recovery.
 *
 * The real function source is loaded with only two substitutions:
 *  - the remote supabase-js import is replaced by a local stub client;
 *  - `Deno.serve` / `Deno.env` are provided by the test harness.
 * Everything else — validation, verifyAdmin, createSingleUser, orphan
 * recovery — is the exact code that would be deployed.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { resetStub } from './edge-stub';

/* eslint-disable @typescript-eslint/no-explicit-any */

type Handler = (req: Request) => Promise<Response>;
let handler: Handler;

const GENERATED = join(process.cwd(), 'src/__tests__/.generated-admin-users.ts');

beforeAll(async () => {
  const source = readFileSync(
    join(process.cwd(), 'supabase/functions/admin-users/index.ts'),
    'utf8',
  );
  const transformed = source.replace(
    /^import \{ createClient \} from 'https:\/\/esm\.sh\/@supabase\/supabase-js@2';$/m,
    `import { createClient } from './edge-stub';`,
  );
  if (transformed === source) throw new Error('Import substitution failed.');

  (globalThis as any).Deno = {
    env: { get: (key: string) => `test-${key}` },
    serve: (h: Handler) => {
      (globalThis as any).__adminUsersHandler = h;
    },
  };
  writeFileSync(GENERATED, transformed);
  // Generated just above from the real Edge Function source; absent at
  // type-check time by design.
  // @ts-expect-error generated at runtime
  await import(/* @vite-ignore */ './.generated-admin-users');
  handler = (globalThis as any).__adminUsersHandler as Handler;
  if (typeof handler !== 'function') throw new Error('Edge Function handler not captured.');
});

afterAll(() => {
  try {
    unlinkSync(GENERATED);
  } catch {
    /* already removed */
  }
});

interface ProfileLookup {
  data: unknown;
  error: unknown;
}

function makeService(profileById: ProfileLookup) {
  const calls = {
    createUserAttempts: 0,
    deleteUser: [] as string[],
    profileInserts: [] as Record<string, unknown>[],
  };

  function builder(table: string) {
    const filters: Record<string, unknown> = {};
    const b: any = {
      select: () => b,
      eq: (key: string, value: unknown) => {
        filters[key] = value;
        return b;
      },
      maybeSingle: async () => {
        if (table === 'profiles' && 'username' in filters) return { data: null, error: null };
        if (table === 'profiles' && 'id' in filters) return profileById;
        return { data: null, error: null };
      },
      single: async () =>
        table === 'profiles' ? { data: { role: 'admin' }, error: null } : { data: null, error: null },
      insert: async (row: Record<string, unknown>) => {
        if (table === 'profiles') calls.profileInserts.push(row);
        return { error: null };
      },
      update: () => b,
      then: (resolve: (v: { error: null }) => void) => resolve({ error: null }),
    };
    return b;
  }

  const service: any = {
    from: (table: string) => builder(table),
    auth: {
      admin: {
        createUser: async () => {
          calls.createUserAttempts += 1;
          if (calls.createUserAttempts === 1) {
            return { data: { user: null }, error: { message: 'User already registered' } };
          }
          return { data: { user: { id: 'new-user-1' } }, error: null };
        },
        listUsers: async () => ({
          data: { users: [{ id: 'orphan-1', email: 'eleve.test@classroom.local' }] },
          error: null,
        }),
        deleteUser: async (id: string) => {
          calls.deleteUser.push(id);
          return { error: null };
        },
        updateUserById: async () => ({ error: null }),
      },
    },
  };

  const userClient: any = {
    auth: {
      getUser: async () => ({ data: { user: { id: 'admin-1' } }, error: null }),
    },
  };

  return { service, userClient, calls };
}

async function createUserRequest() {
  return handler(
    new Request('https://example.test/functions/v1/admin-users', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer jeton-admin',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'create_user',
        username: 'eleve.test',
        display_name: 'Élève Test',
        role: 'student',
        class_id: null,
      }),
    }),
  );
}

describe('admin-users — récupération de compte orphelin', () => {
  it('profil trouvé : refuse et ne supprime jamais le compte Auth', async () => {
    const { service, userClient, calls } = makeService({ data: { id: 'orphan-1' }, error: null });
    resetStub([service, userClient]);

    const res = await createUserRequest();
    const body = (await res.json()) as { error?: string };

    expect(res.status).toBe(400);
    expect(body.error).toContain('déjà utilisé');
    expect(calls.deleteUser).toEqual([]);
    expect(calls.createUserAttempts).toBe(1);
    expect(calls.profileInserts).toEqual([]);
  });

  it('profil absent (requête réussie) : supprime l’orphelin et recrée le compte', async () => {
    const { service, userClient, calls } = makeService({ data: null, error: null });
    resetStub([service, userClient]);

    const res = await createUserRequest();
    const body = (await res.json()) as { user?: { id: string }; temp_password?: string };

    expect(res.status).toBe(200);
    expect(body.user?.id).toBe('new-user-1');
    expect(calls.deleteUser).toEqual(['orphan-1']);
    expect(calls.createUserAttempts).toBe(2);
    expect(calls.profileInserts).toHaveLength(1);
    expect(calls.profileInserts[0].id).toBe('new-user-1');
  });

  it('échec de la vérification du profil : abandonne, ne supprime rien, ne réessaie pas', async () => {
    const { service, userClient, calls } = makeService({
      data: null,
      error: { message: 'connection reset by peer' },
    });
    resetStub([service, userClient]);

    const res = await createUserRequest();
    const body = (await res.json()) as { error?: string };

    expect(res.status).toBe(400);
    expect(body.error).toContain('Impossible de vérifier');
    // A database/network error must never be read as "profile is missing".
    expect(calls.deleteUser).toEqual([]);
    expect(calls.createUserAttempts).toBe(1);
    expect(calls.profileInserts).toEqual([]);
  });
});
