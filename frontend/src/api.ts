export async function mutation(path: string, method: string, body?: unknown, extraHeaders: Record<string, string> = {}): Promise<Response> {
  const csrf = await fetch('/api/v1/auth/csrf', { credentials: 'same-origin', cache: 'no-store' });
  if (!csrf.ok) throw new Error('Could not connect to the service.');
  const { token, headerName } = await csrf.json() as { token: string; headerName: string };
  return fetch(path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...extraHeaders, [headerName]: token }, body: body === undefined ? undefined : JSON.stringify(body) });
}
