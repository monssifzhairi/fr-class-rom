/* Test stub replacing the supabase-js import inside the Edge Function source. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const stub: { clients: any[]; calls: number } = { clients: [], calls: 0 };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function createClient(): any {
  const client = stub.clients[stub.calls];
  stub.calls += 1;
  return client;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function resetStub(clients: any[]): void {
  stub.clients = clients;
  stub.calls = 0;
}
