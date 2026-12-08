/**
 * Customer account client (www.alaynaas.com/account and /track).
 * Talks to /api/store/account/* and /api/store/track (BASE already ends in /store). Nothing here is cached.
 *
 * Session: the token and a copy of the profile live in localStorage. When the API says the
 * session is no longer valid (signed out elsewhere, password changed), the session is cleared.
 */
const BASE = process.env.NEXT_PUBLIC_API_URL;
const TOKEN = 'aly_ctoken';
const USER = 'aly_user';

const isBrowser = () => typeof window !== 'undefined';

export function getSession() {
  if (!isBrowser()) return null;
  try {
    const token = localStorage.getItem(TOKEN);
    const user = JSON.parse(localStorage.getItem(USER) || 'null');
    if (!token || !user) {
      // Sessions from the old placeholder sign-in (no real token) are dropped
      localStorage.removeItem('aly_token');
      if (!token) localStorage.removeItem(USER);
      return null;
    }
    return { token, user };
  } catch { return null; }
}

export function saveSession({ token, user }) {
  if (!isBrowser()) return;
  try {
    if (token) localStorage.setItem(TOKEN, token);
    if (user) localStorage.setItem(USER, JSON.stringify(user));
    window.dispatchEvent(new Event('aly-session'));
  } catch { /* private mode */ }
}

export function clearSession() {
  if (!isBrowser()) return;
  try {
    localStorage.removeItem(TOKEN); localStorage.removeItem(USER); localStorage.removeItem('aly_token');
    window.dispatchEvent(new Event('aly-session'));
  } catch { /* private mode */ }
}

/** Authorization header for the signed-in customer (used by checkout to link the order). */
export function authHeader() {
  const s = getSession();
  return s ? { Authorization: `Bearer ${s.token}` } : {};
}

async function call(path, { method = 'GET', body, auth = false } = {}) {
  if (!BASE) throw new Error('The store is offline. Please try again shortly.');
  const res = await fetch(`${BASE}${path}`, {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(auth ? authHeader() : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (auth && res.status === 401) clearSession();
    const msg = Array.isArray(json.details) && json.details.length
      ? json.details.map((d) => d.message).join(' ')
      : json.error || 'Something went wrong. Please try again.';
    throw Object.assign(new Error(msg), { status: res.status, code: json.code });
  }
  return json.data;
}

const withSession = (p) => p.then((d) => { saveSession(d); return d; });

export const register = (data) => withSession(call('/account/register', { method: 'POST', body: data }));
export const login = (data) => withSession(call('/account/login', { method: 'POST', body: data }));
export const forgotPassword = (email, lang) => call('/account/forgot', { method: 'POST', body: { email, lang: lang === 'ar' ? 'ar' : 'en' } });
export const resetPassword = (token, password) => withSession(call('/account/reset', { method: 'POST', body: { token, password } }));
export const verifyEmail = (token) => call('/account/verify', { method: 'POST', body: { token } });
export const resendVerify = () => call('/account/verify/resend', { method: 'POST', auth: true });

export const getMe = () => call('/account/me', { auth: true }).then((user) => { saveSession({ user }); return user; });
export const updateMe = (data) => call('/account/me', { method: 'PUT', body: data, auth: true }).then((user) => { saveSession({ user }); return user; });
export const changePassword = (current_password, new_password) =>
  withSession(call('/account/password', { method: 'PUT', body: { current_password, new_password }, auth: true }));

export const getAddresses = () => call('/account/addresses', { auth: true });
export const saveAddress = (a) => call(a.id ? `/account/addresses/${a.id}` : '/account/addresses', {
  method: a.id ? 'PUT' : 'POST', auth: true,
  body: { label: a.label || '', name: a.name, phone: a.phone || '', emirate: Number(a.emirate) || 0, line: a.line, is_default: Boolean(a.is_default) },
});
export const makeDefaultAddress = (id) => call(`/account/addresses/${id}/default`, { method: 'POST', auth: true });
export const deleteAddress = (id) => call(`/account/addresses/${id}`, { method: 'DELETE', auth: true });

export const getOrders = () => call('/account/orders', { auth: true });
export const getOrder = (number) => call(`/account/orders/${encodeURIComponent(number)}`, { auth: true });
export const trackOrder = (order_number, contact) => call('/track', { method: 'POST', body: { order_number, contact } });
