/**
 * First-party store analytics (shown in Admin > Analytics). No cookies, no third parties:
 * a random visitor id and the current session live in this browser's localStorage only.
 *
 * A session ends after 30 minutes without activity. Its traffic source (referring site / UTM tags)
 * is captured when it starts and sent with every event of that session.
 * Events: page_view, product_view, add_to_cart, checkout, purchase, plus a ping every 30s while
 * the tab is visible (powers "visitors right now"). Sending never blocks or breaks the page.
 */
const BASE = process.env.NEXT_PUBLIC_API_URL; // ends in /store
const SESSION_MS = 30 * 60 * 1000;

const rid = () => (Math.random().toString(36).slice(2, 10) + Date.now().toString(36)).slice(0, 16);
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

function visitor() {
  let v = read('aly_vid');
  if (!v || !v.id) { v = { id: rid(), first: null }; write('aly_vid', v); }
  return v;
}

function session() {
  const now = Date.now();
  let s = read('aly_sess');
  if (!s || !s.id || now - (s.last || 0) > SESSION_MS) {
    let ref = '';
    try {
      const r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.hostname !== window.location.hostname) ref = r.hostname;
    } catch { /* no referrer */ }
    const q = new URLSearchParams(window.location.search);
    s = { id: rid(), last: now, r: ref, us: q.get('utm_source') || '', um: q.get('utm_medium') || '', uc: q.get('utm_campaign') || '' };
    const v = visitor();
    if (!v.first) { v.first = s.id; write('aly_vid', v); } // the visitor's first session = "new visitor"
  }
  s.last = now;
  write('aly_sess', s);
  return s;
}

/** Send one event. `extra`: { pid, val, o } (product id, value in AED, order number). */
export function insight(type, extra = {}) {
  if (typeof window === 'undefined' || !BASE) return;
  try {
    const s = session();
    const v = visitor();
    const lang = window.location.pathname === '/ar' || window.location.pathname.startsWith('/ar/') ? 'ar' : 'en';
    const path = window.location.pathname.replace(/^\/ar(?=\/|$)/, '') || '/';
    fetch(`${BASE}/activity`, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        t: type, s: s.id, v: v.id, nv: v.first === s.id ? 1 : 0, p: path, l: lang,
        r: s.r, us: s.us, um: s.um, uc: s.uc, ...extra,
      }),
    }).catch(() => {});
  } catch { /* analytics must never break the shop */ }
}

let pinging = null;
/** Keep "visitors right now" accurate while the tab is open and visible. */
export function startLivePing() {
  if (typeof window === 'undefined' || pinging) return;
  pinging = setInterval(() => { if (document.visibilityState === 'visible') insight('ping'); }, 30000);
}
