/**
 * Abandoned-cart drafts (Admin > Abandoned carts).
 * The checkout saves the bag with the shopper's contact details once a valid email or phone is typed,
 * so the team can send a "complete your order" link (/cart?restore=<token>) if no order follows.
 * The token lives in localStorage; the placed order sends it so the draft is closed.
 */
const BASE = process.env.NEXT_PUBLIC_API_URL; // ends in /store
const KEY = 'aly_draft';

export const getDraftToken = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setDraftToken = (t) => { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* private mode */ } };

export async function saveCheckoutDraft({ name, email, phone, lang, items }) {
  if (!BASE || !items?.length) return;
  try {
    const res = await fetch(`${BASE}/checkout-draft`, {
      method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: getDraftToken() || null, name, email, phone, lang, items }),
    });
    const json = await res.json().catch(() => ({}));
    if (json?.data?.token) setDraftToken(json.data.token);
  } catch { /* never blocks the checkout */ }
}

/** Items saved in a draft, for the restore link. Returns null when the link is not valid. */
export async function loadCheckoutDraft(token) {
  if (!BASE || !/^[a-f0-9]{32}$/.test(String(token || ''))) return null;
  try {
    const res = await fetch(`${BASE}/checkout-draft/${token}`, { cache: 'no-store' });
    const json = await res.json().catch(() => ({}));
    return res.ok ? json.data : null;
  } catch { return null; }
}
