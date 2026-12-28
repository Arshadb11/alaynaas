'use client';
import { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { dict, SHIPPING_FEE, SHIPPING_FREE_OVER } from '@/lib/i18n';
import { track } from '@/lib/track';
import { pickVariant } from '@/lib/variants';
import { checkCoupon } from '@/lib/api';
import { loadCheckoutDraft, setDraftToken } from '@/lib/checkoutDraft';
import { useRouter } from 'next/navigation';
import { isBuildable } from '@/lib/setBuilder';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

// Pages with a dark opening call useTone('light') so the transparent header turns ivory.
export function useTone(tone) {
  const { setTone } = useApp();
  useEffect(() => {
    setTone(tone);
    return () => setTone('dark');
  }, [tone, setTone]);
}

export default function Providers({ initialLang, settings = {}, children }) {
  const [lang, setLangState] = useState(initialLang);
  const router = useRouter();
  const [items, setItems] = useState([]); // { id, slug, qty, price, name, image, size }
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const [tone, setTone] = useState('dark');
  const toastTimer = useRef();

  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem('aly_cart') || '[]')); } catch {}
    try { localStorage.removeItem('aly_ritual'); } catch {} // the retired Crown Ritual discount
    setReady(true);
  }, []);
  // "Complete your order" link from an abandoned-cart reminder: ?restore=<token> puts that bag back
  useEffect(() => {
    if (!ready) return;
    const u = new URL(window.location.href);
    const token = u.searchParams.get('restore');
    if (!token) return;
    u.searchParams.delete('restore');
    window.history.replaceState(null, '', u.pathname + u.search);
    loadCheckoutDraft(token).then((d) => {
      if (!d || !d.items?.length) return;
      setItems((prev) => {
        const next = [...prev];
        d.items.forEach((it) => { const i = next.findIndex((x) => x.id === it.id); if (i >= 0) next[i] = { ...next[i], qty: Math.max(next[i].qty, it.qty) }; else next.push(it); });
        return next;
      });
      if (d.status === 'open') setDraftToken(token);
      setDrawer(true);
    });
  }, [ready]);
  useEffect(() => { if (ready) localStorage.setItem('aly_cart', JSON.stringify(items)); }, [items, ready]);
  useEffect(() => { document.body.style.overflow = drawer || menu ? 'hidden' : ''; }, [drawer, menu]);

  // The URL decides the language (/ar/... = Arabic); keep state in step with soft navigations.
  useEffect(() => { setLangState(initialLang); }, [initialLang]);

  const setLang = useCallback((l) => {
    document.cookie = `lang=${l}; path=/; max-age=31536000`;
    const { pathname, search, hash } = window.location;
    const bare = pathname.replace(/^\/ar(?=\/|$)/, '') || '/';
    const next = (l === 'ar' ? '/ar' + (bare === '/' ? '' : bare) : bare) + search + hash;
    window.location.assign(next);
  }, []);

  const t = dict[lang];
  // Localise { en, ar } objects; falls back to English when a translation is missing.
  const L = useCallback((o) => (o && typeof o === 'object' && !Array.isArray(o) ? o[lang] ?? o.en : o), [lang]);
  const money = useCallback(
    (n) => (lang === 'ar' ? `${Number(n).toLocaleString('ar-AE')} د.إ` : `AED ${Number(n).toLocaleString('en-AE')}`),
    [lang]
  );

  // Dynamic shipping calculation from Admin Settings
  const shippingFee = Number(settings?.shipping_fee ?? SHIPPING_FEE);
  const shippingFreeOver = Number(settings?.shipping_free_over ?? SHIPPING_FREE_OVER);

  // addItem(product, qty, variant?) - a variant ({ key, label, price }) is one purchasable size; each size is its own cart line.
  const addItem = (product, qty = 1, wanted) => {
    // A set the shopper builds (Discovery Set) is never added empty: open its page to choose the contents
    if (isBuildable(product)) {
      setDrawer(false);
      router.push(`${lang === 'ar' ? '/ar' : ''}/fragrance/${product.slug}#build`);
      return;
    }
    // Quick "Add" buttons pass the first size; when it is sold out, take the size that is in stock
    const variant = pickVariant(product, wanted);
    const id = variant ? `${product.id}-${variant.key}` : product.id;
    const price = variant ? variant.price : product.price;
    const size = variant ? variant.label : product.size;
    track('add_to_cart', { value: price * qty, items: [{ id, productId: product.id, name: product.name, price, qty }] });
    setItems((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) return prev.map((i) => (i.id === id ? { ...i, qty: i.qty + qty } : i));
      return [...prev, { id, productId: product.id, slug: product.slug, qty, price, name: product.name, image: product.image, size, variant: variant?.key }];
    });
    setDrawer(true);
  };
  // addSamples({ code, name, size }): the free Atelier sample set of one result (0 AED, delivery only).
  // One set per bag: the line carries `samples` (the result code) and `href` (its result page).
  const addSamples = ({ code, name, size }) => {
    setItems((prev) => [
      ...prev.filter((i) => !i.samples),
      { id: `samples-${code}`, samples: code, href: `/atelier/${code}`, qty: 1, price: 0, name, image: '/images/atelier/vial-2ml.jpg', size },
    ]);
    track('add_to_cart', { value: 0, items: [{ id: `samples-${code}`, name, price: 0, qty: 1 }] });
  };
  // addSet(product, picks, box): a built set as its own bag line. picks = [{ id, name, name_ar, image }], box = { key, en, ar }.
  // Same picks + same box = the same line (quantity goes up); anything different is a new line.
  const addSet = (product, picks, box, qty = 1) => {
    const b = product.builder || {};
    const id = `${product.id}-set-${picks.map((p) => p.id).join('.')}-${box ? box.key : 'none'}`;
    const size = `${picks.length} × ${b.pickSize || '10ml'}`;
    track('add_to_cart', { value: product.price * qty, items: [{ id, productId: product.id, name: product.name, price: product.price, qty }] });
    setItems((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) return prev.map((i) => (i.id === id ? { ...i, qty: i.qty + qty } : i));
      return [...prev, {
        id, productId: product.id, slug: product.slug, qty, price: product.price, name: product.name, image: product.image, size,
        picks: picks.map((p) => ({ id: p.id, name: p.name, name_ar: p.name_ar || '' })), box: box ? { key: box.key, en: box.en, ar: box.ar } : null,
      }];
    });
    setDrawer(true);
  };
  const setQty = (id, qty) => setItems((p) => (qty < 1
    ? p.filter((i) => i.id !== id)
    : p.map((i) => (i.id === id ? { ...i, qty: i.samples ? 1 : qty } : i))));
  const removeItem = (id) => setItems((p) => p.filter((i) => i.id !== id));
  const clearCart = () => setItems([]);
  const notify = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  // Coupon applied at checkout; kept for the visit so the drawer and cart show the same reduced prices.
  const [coupon, setCoupon] = useState(null); // { code, discount, free_shipping, label, lines } from the API
  const [couponErr, setCouponErr] = useState('');
  const couponPhone = useRef('');
  useEffect(() => {
    try { const c = JSON.parse(sessionStorage.getItem('aly_coupon') || 'null'); if (c?.code) setCoupon(c); } catch {}
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { coupon ? sessionStorage.setItem('aly_coupon', JSON.stringify(coupon)) : sessionStorage.removeItem('aly_coupon'); } catch {}
  }, [coupon, ready]);
  const applyCoupon = useCallback(async (code, phone) => {
    if (phone !== undefined) couponPhone.current = phone;
    setCouponErr('');
    try {
      const c = await checkCoupon(code, itemsRef.current, couponPhone.current);
      setCoupon(c);
      return c;
    } catch (e) {
      setCoupon(null);
      setCouponErr(e.message || (lang === 'ar' ? 'رمز القسيمة غير صالح' : 'This coupon code is not valid'));
      throw e;
    }
  }, [lang]);
  const removeCoupon = useCallback(() => { setCoupon(null); setCouponErr(''); }, []);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  // The bag changed: check the applied code again so every price shown stays true
  const bagKey = items.map((i) => `${i.id}:${i.qty}`).join(',');
  const couponCode = coupon?.code;
  useEffect(() => {
    if (!ready || !couponCode) return;
    if (!items.length) { setCoupon(null); return; }
    applyCoupon(couponCode).catch(() => {});
  }, [bagKey, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const totals = useMemo(() => {
    const count = items.reduce((s, i) => s + i.qty, 0);
    const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
    const samplesOnly = items.length > 0 && items.every((i) => i.samples);
    const shipping = items.length === 0 ? 0
      : samplesOnly ? Number(settings?.atelier_samples_delivery ?? 18) // Admin > Storefront > Atelier
        : subtotal >= shippingFreeOver ? 0 : shippingFee;
    return {
      count,
      subtotal,
      shipping,
      total: subtotal + shipping,
      freeLeft: Math.max(0, shippingFreeOver - subtotal),
      freeProgress: Math.min(1, subtotal / shippingFreeOver),
    };
  }, [items, shippingFee, shippingFreeOver, settings?.atelier_samples_delivery]);

  if (settings?.maintenance_mode) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0b0a09', color: '#e8dfd5', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center' }}>
        <h1 style={{ fontSize: '2.5rem', letterSpacing: '0.2em', textTransform: 'uppercase', marginBottom: '1rem', color: '#D4AF37' }}>
          {settings.store_name || 'ALAYNAAS'}
        </h1>
        <p style={{ fontSize: '0.875rem', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#a8a29e', marginBottom: '2rem' }}>
          {settings.store_tagline || 'For those who carry the crown'}
        </p>
        <div style={{ maxWidth: '480px', padding: '1.5rem', border: '1px solid rgba(212, 175, 55, 0.3)', borderRadius: '1rem', background: 'rgba(0,0,0,0.5)' }}>
          <p style={{ lineHeight: '1.7', fontSize: '1rem' }}>
            {settings.maintenance_message || 'ALAYNAAS online boutique is currently undergoing scheduled enhancements.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <Ctx.Provider value={{ lang, setLang, t, L, money, items, addItem, addSet, addSamples, setQty, removeItem, clearCart, totals, ready, coupon, couponErr, setCouponErr, applyCoupon, removeCoupon, drawer, setDrawer, menu, setMenu, tone, setTone, notify, settings }}>
      {children}
      <div className={`toast ${toast ? 'show' : ''}`} role="status" aria-live="polite">{toast}</div>
    </Ctx.Provider>
  );
}
