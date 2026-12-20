let token = sessionStorage.getItem('token');
let onAuthLost = () => {};

export const setToken = (t) => { token = t; t ? sessionStorage.setItem('token', t) : sessionStorage.removeItem('token'); };
export const hasToken = () => !!token;
export const setAuthLostHandler = (fn) => { onAuthLost = fn; };

// Errors with a .status came from the server; errors without one are network failures (used by the offline queue)
export async function api(path, { method = 'GET', body, auth } = {}) {
  const bearer = auth || token;
  const r = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(bearer && { Authorization: `Bearer ${bearer}` }) },
    body: body && JSON.stringify(body),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && token) { setToken(null); onAuthLost(); }
    throw Object.assign(new Error(data.error || 'Request failed'), { status: r.status });
  }
  return data;
}
