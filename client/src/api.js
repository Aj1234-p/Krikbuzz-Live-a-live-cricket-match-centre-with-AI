const TOKEN_KEY = 'krikbuzz_auth';

export const loadSession = () => {
  try { return JSON.parse(localStorage.getItem(TOKEN_KEY)) || null; } catch { return null; }
};
export const saveSession = (s) => localStorage.setItem(TOKEN_KEY, JSON.stringify(s));
export const clearSession = () => localStorage.removeItem(TOKEN_KEY);

// One place for every request: adds the bearer token and turns errors into thrown Errors
export async function api(path, { method = 'GET', body } = {}) {
  const session = loadSession();      
  let res;
  try {
    res = await fetch(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // no network, or the server is switched off
    const err = new Error('Cannot reach the server. Check your internet connection and try again.');
    err.status = 0;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // A logged-in person whose session stopped being valid (suspended, removed, token expired) is signed out
    if (session?.token && !path.startsWith('/api/auth/') && (res.status === 401 || data.code === 'suspended')) {
      clearSession();
      window.location.reload();
    }
    const fallback = [502, 503, 504].includes(res.status)
      ? 'The server is not reachable right now. Please try again in a moment.'
      : `Request failed (${res.status})`;
    const err = new Error(data.error || fallback);
    err.status = res.status;
    throw err;
  }
  return data;
}
