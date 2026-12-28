'use client';
import Link from '@/components/Link';
import Image from 'next/image';
import { useState, useEffect } from 'react';
import { useApp } from './Providers';
import { Icon } from './Chrome';
import { createOrder } from '@/lib/api';
import { getSession, getAddresses } from '@/lib/account';
import { saveCheckoutDraft, getDraftToken, setDraftToken } from '@/lib/checkoutDraft';
import { withCoupon } from '@/lib/coupon';
import LinePrice from './LinePrice';
import { setContentsText } from '@/lib/setBuilder';
import { track } from '@/lib/track';
import { policies } from '@/lib/data';

// Payment methods offered at checkout. Card is hidden until a payment gateway is connected
// (the order API refuses card orders too); add 'card' back here once payments are live.
const PAYMENT_OPTIONS = ['cod'];
const EMIRATES_EN = ['Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah'];

function Totals({ children, compact, couponSlot }) {
  const { t, lang, money, totals: bag, coupon } = useApp();
  const totals = withCoupon(bag, coupon);
  const msg = coupon?.free_shipping ? t.cart.freeDone : totals.freeLeft > 0 ? t.cart.freeLeft.replace('{amt}', money(totals.freeLeft)) : t.cart.freeDone;
  return (
    <>
      <div className="ck-ship"><p>{msg}</p><div className="ck-bar"><i style={{ transform: `scaleX(${coupon?.free_shipping ? 1 : totals.freeProgress})` }} /></div></div>
      {couponSlot}
      <div className="ck-rows">
        <div><span>{t.cart.subtotal}</span><span>{money(totals.subtotal)}</span></div>
        {totals.discount > 0 && <div className="ck-disc"><span>{lang === 'ar' ? `القسيمة ${coupon.code}` : `Coupon ${coupon.code}`}</span><span>−{money(totals.discount)}</span></div>}
        <div><span>{t.cart.shipping}</span><span>{totals.shipping ? money(totals.shipping) : t.cart.free}</span></div>
        <div className="ck-total"><span>{t.cart.total}</span><strong>{money(totals.total)}</strong></div>
      </div>
      <p className="ck-vat">{t.cart.vat}</p>
      {children}
      {!compact && <TrustList />}
    </>
  );
}

function TrustList() {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const items = ar
    ? [['lock', 'دفع آمن ومشفّر'], ['cash', 'الدفع عند الاستلام متاح'], ['returns', 'إرجاع خلال 7 أيام']]
    : [['lock', 'Secure, encrypted checkout'], ['cash', 'Cash on delivery available'], ['returns', '7-day easy returns']];
  return (
    <ul className="ck-trust">
      {items.map(([n, s]) => <li key={n}><Icon n={n} size={18} />{s}</li>)}
    </ul>
  );
}

function Field({ label, error, children }) {
  return <label className={`fld ${error ? 'err' : ''}`}><span>{label}</span>{children}{error && <em>{error}</em>}</label>;
}

function Steps({ n }) {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const s = ar ? ['السلة', 'إتمام الطلب', 'التأكيد'] : ['Cart', 'Checkout', 'Confirmation'];
  return (
    <ol className="ck-steps">
      {s.map((x, i) => <li key={x} className={i + 1 === n ? 'on' : i + 1 < n ? 'done' : ''}><b>{i + 1 < n ? <Icon n="check" size={12} /> : i + 1}</b><span>{x}</span></li>)}
    </ol>
  );
}

export function CartView() {
  const { t, L, lang, money, items, setQty, removeItem } = useApp();
  const ar = lang === 'ar';
  if (!items.length)
    return (
      <div className="ck ck-empty">
        <span className="ck-emptyic"><Icon n="bag" size={34} /></span>
        <h1>{t.cart.empty}</h1>
        <p>{t.cart.emptySub}</p>
        <div className="ck-actions">
          <Link href="/shop" className="btn">{t.cart.continue}</Link>
          <Link href="/discover" className="btn btn-line">{ar ? 'اكتشف عطرك' : 'Discover your scent'}</Link>
        </div>
      </div>
    );
  return (
    <div className="ck">
      <div className="ck-head">
        <Steps n={1} />
        <h1>{t.cart.title}<small>{items.reduce((a, i) => a + i.qty, 0)} {ar ? 'منتج' : (items.reduce((a, i) => a + i.qty, 0) === 1 ? 'item' : 'items')}</small></h1>
      </div>
      <div className="ck-layout">
        <div className="ck-lines">
          {items.map((i) => (
            <div className="ck-line" key={i.id}>
              <Link href={i.href || `/fragrance/${i.slug}`} className="ck-img"><Image src={i.image} alt={L(i.name)} fill sizes="120px" /></Link>
              <div className="ck-info">
                <Link href={i.href || `/fragrance/${i.slug}`} className="ck-name">{L(i.name)}</Link>
                <span className="ck-meta">{i.size} · {i.price ? money(i.price) : t.cart.free}</span>
                {i.picks && <span className="ck-set">{setContentsText(i, lang === 'ar')}</span>}
                {!i.samples && (
                  <div className="ck-qty">
                    <button type="button" onClick={() => setQty(i.id, i.qty - 1)} aria-label="-"><Icon n="minus" size={14} /></button>
                    <span>{i.qty}</span>
                    <button type="button" onClick={() => setQty(i.id, i.qty + 1)} aria-label="+"><Icon n="plus" size={14} /></button>
                  </div>
                )}
              </div>
              <div className="ck-end">
                <strong><LinePrice item={i} /></strong>
                <button type="button" className="ck-rm" onClick={() => removeItem(i.id)}>{t.cart.remove}</button>
              </div>
            </div>
          ))}
          <Link href="/shop" className="ck-back">{ar ? '→' : '←'} {t.cart.continue}</Link>
        </div>
        <aside className="ck-sum">
          <h2>{t.checkout.summary}</h2>
          <Totals><Link href="/checkout" className="btn btn-block">{t.cart.checkout}</Link></Totals>
        </aside>
      </div>
    </div>
  );
}

export function CheckoutView() {
  const { t, L, lang, items, totals, clearCart, money, coupon, couponErr, setCouponErr, applyCoupon: applyShared, removeCoupon } = useApp();
  const ar = lang === 'ar';
  const [f, setF] = useState({ name: '', email: '', phone: '', emirate: 1, address: '', notes: '', payment: 'cod' });
  useEffect(() => { if (items.length) track('begin_checkout', { value: totals.total, items }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [apiErr, setApiErr] = useState('');
  const [done, setDone] = useState(null);
  const [open, setOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [checking, setChecking] = useState(false);
  const phoneFull = () => (f.phone.replace(/\D/g, '') ? `+971${f.phone.replace(/\D/g, '').slice(-9)}` : '');
  // Abandoned-cart draft: saved (debounced) once a valid email or a full mobile number is typed
  useEffect(() => {
    const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim());
    const okPhone = f.phone.replace(/\D/g, '').length >= 9;
    if (!items.length || (!okEmail && !okPhone) || done) return undefined;
    const t = setTimeout(() => saveCheckoutDraft({ name: f.name.trim(), email: okEmail ? f.email.trim() : '', phone: okPhone ? phoneFull() : '', lang: ar ? 'ar' : 'en', items }), 1500);
    return () => clearTimeout(t);
  }, [f.name, f.email, f.phone, items]); // eslint-disable-line react-hooks/exhaustive-deps
  async function applyCoupon(code = couponInput) {
    const c = String(code || '').trim().toUpperCase();
    if (!c) return;
    setChecking(true);
    try {
      await applyShared(c, phoneFull());
      setCouponInput('');
    } catch {
      setCouponInput(c);
    } finally {
      setChecking(false);
    }
  }
  // Signed-in customers: name, email, phone and default address come from their account
  useEffect(() => {
    const s = getSession();
    if (!s) return;
    const local9 = (v) => String(v || '').replace(/\D/g, '').slice(-9);
    const fill = (u, a) => setF((p) => ({
      ...p,
      name: p.name || a?.name || u?.name || '',
      email: p.email || u?.email || '',
      phone: p.phone || local9(a?.phone || u?.phone),
      emirate: a ? a.emirate : p.emirate,
      address: p.address || a?.line || '',
    }));
    fill(s.user, null);
    getAddresses().then((list) => fill(s.user, list.find((x) => x.is_default) || list[0])).catch(() => {});
  }, []);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (errs[k]) setErrs({ ...errs, [k]: '' }); };

  if (done)
    return (
      <div className="ck ck-done">
        <Steps n={3} />
        <span className="ck-tick"><Icon n="check" size={30} /></span>
        <h1>{t.checkout.thanks}</h1>
        <p className="ck-lead">{t.checkout.thanksSub}</p>
        <div className="ck-orderid"><span>{t.checkout.orderNo}</span><strong>{done.order_number || done.id}</strong></div>
        <p className="ck-note">{t.checkout.thanksText}</p>
        <ul className="ck-next">
          {(ar
            ? [['mail', 'سنراجع طلبك ونؤكده معك.'], ['truck', 'يصلك الطلب خلال 2–5 أيام عمل.'], ['cash', 'ادفع عند الاستلام إن اخترت ذلك.']]
            : [['mail', 'We review and confirm your order with you.'], ['truck', 'Delivered within 2–5 working days.'], ['cash', 'Pay on delivery if you chose cash.']]
          ).map(([n, s]) => <li key={n}><Icon n={n} size={18} />{s}</li>)}
        </ul>
        <div className="ck-actions">
          <Link href="/shop" className="btn">{t.cart.continue}</Link>
          <Link href={getSession() ? `/account?order=${encodeURIComponent(done.order_number || done.id)}` : `/track?order=${encodeURIComponent(done.order_number || done.id)}`} className="btn btn-line">{ar ? 'تتبّع طلبي' : 'Track my order'}</Link>
        </div>
      </div>
    );
  if (!items.length)
    return (
      <div className="ck ck-empty">
        <span className="ck-emptyic"><Icon n="bag" size={34} /></span>
        <h1>{t.checkout.empty}</h1>
        <div className="ck-actions"><Link href="/shop" className="btn">{t.cart.continue}</Link></div>
      </div>
    );

  const validate = () => {
    const e = {};
    if (!f.name.trim()) e.name = t.checkout.required;
    if (!f.email.trim()) e.email = t.checkout.required;
    else if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = t.checkout.badEmail;
    const digits = f.phone.replace(/\D/g, '');
    if (!digits) e.phone = t.checkout.required;
    else if (!/^(971)?0?5\d{8}$/.test(digits)) e.phone = t.checkout.badPhone;
    if (!f.address.trim()) e.address = t.checkout.required;
    return e;
  };
  const submit = async (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrs(e);
    if (Object.keys(e).length) { document.querySelector('.fld.err')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    setBusy(true); setApiErr('');
    try {
      const order = await createOrder({
        customer: { name: f.name, email: f.email, phone: `+971${f.phone.replace(/\D/g, '').slice(-9)}` },
        address: { emirate: EMIRATES_EN[f.emirate], line: f.address },
        notes: f.notes, payment: f.payment, currency: 'AED', lang: lang === 'ar' ? 'ar' : 'en',
        items: items.filter((i) => !i.samples).map((i) => ({
          id: Number(i.productId || parseInt(i.id, 10)),
          qty: i.qty,
          price: i.price,
          variant: i.variant || null,
          name: i.name,
          // a built set (Discovery Set): its perfumes and box, re-checked by the server
          ...(i.picks ? { set_picks: i.picks.map((p) => p.id), ...(i.box ? { box: i.box.key } : {}) } : {}),
        })),
        // Free Atelier samples: the server rebuilds the six lines from the result code
        atelier_samples: items.find((i) => i.samples)?.samples || undefined,
        coupon_code: coupon?.code || undefined,
        draft_token: getDraftToken() || undefined,
        totals: withCoupon(totals, coupon),
      });
      track('purchase', { transaction_id: order.order_number || order.id, value: totals.total, items });
      setDraftToken(''); clearCart(); setDone(order); window.scrollTo({ top: 0 });
    } catch (err) { setApiErr(err.message); }
    setBusy(false);
  };

  const couponSlot = (
    <div className="ck-coupon">
      {coupon ? (
        <p className="ck-coupon-on">
          <span><b dir="ltr">{coupon.code}</b> · {coupon.label}</span>
          <button type="button" className="link" onClick={removeCoupon}>{t.cart.remove}</button>
        </p>
      ) : (
        <div className="ck-coupon-row">
          <input
            className="inp" dir="ltr" autoComplete="off" spellCheck={false} maxLength={40}
            placeholder={ar ? 'رمز القسيمة' : 'Coupon code'} aria-label={ar ? 'رمز القسيمة' : 'Coupon code'}
            value={couponInput} onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCouponErr(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } }}
          />
          <button type="button" className="btn btn-line" disabled={checking || !couponInput.trim()} onClick={() => applyCoupon()}>
            {checking ? '…' : ar ? 'تطبيق' : 'Apply'}
          </button>
        </div>
      )}
      {couponErr && <p className="ck-coupon-err">{couponErr}</p>}
    </div>
  );
  // Mobile shows the coupon field outside the collapsed summary, so the summary there leaves it out
  const summaryFor = (slot) => (
    <Totals couponSlot={slot}>
      <div className="ck-mini">
        {items.map((i) => (
          <div className="ck-ms" key={i.id}>
            <span className="ck-msimg"><Image src={i.image} alt="" fill sizes="56px" /><b>{i.qty}</b></span>
            <span>{L(i.name)}{i.picks && <small className="ck-set">{setContentsText(i, lang === 'ar')}</small>}</span>
            <LinePrice item={i} />
          </div>
        ))}
      </div>
    </Totals>
  );
  const payTotal = withCoupon(totals, coupon).total;
  const placeLabel = busy ? t.checkout.placing : `${t.checkout.place} · ${money(payTotal)}`;

  return (
    <div className="ck">
      <div className="ck-head">
        <Steps n={2} />
        <h1>{t.checkout.title}</h1>
      </div>
      <button type="button" className="ck-toggle" onClick={() => setOpen(!open)}><span>{t.checkout.show}</span><strong>{payTotal < totals.total && <s className="ck-toggle-was">{money(totals.total)}</s>}{money(payTotal)}</strong></button>
      {open && <div className="ck-sum ck-sum-m">{summaryFor(null)}</div>}
      <div className="ck-coupon-m">
        <p className="ck-coupon-h">{ar ? 'هل لديك رمز قسيمة؟' : 'Have a coupon code?'}</p>
        {couponSlot}
      </div>
      <form className="ck-layout" onSubmit={submit} noValidate>
        <div className="ck-form">
          <fieldset><legend><i>1</i>{t.checkout.contact}</legend>
            <Field label={t.checkout.name} error={errs.name}><input className="inp" autoComplete="name" value={f.name} onChange={set('name')} /></Field>
            <div className="ck-row2">
              <Field label={t.checkout.email} error={errs.email}><input className="inp" type="email" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
              <Field label={t.checkout.phone} error={errs.phone}>
                <span className="phone-grp"><b dir="ltr">+971</b><input className="inp" dir="ltr" inputMode="tel" autoComplete="tel-national" placeholder="5X XXX XXXX" value={f.phone} onChange={set('phone')} /></span>
                <small className="ck-hint">{ar ? 'رقم جوال إماراتي، مثال: 50 123 4567' : 'UAE mobile number, e.g. 50 123 4567'}</small>
              </Field>
            </div>
          </fieldset>
          <fieldset><legend><i>2</i>{t.checkout.delivery}</legend>
            <Field label={ar ? 'الإمارة' : 'Emirate'}>
              <span className="ck-select"><select className="inp" autoComplete="address-level1" value={f.emirate} onChange={(e) => setF({ ...f, emirate: +e.target.value })}>{t.emirates.map((em, i) => <option key={i} value={i}>{em}</option>)}</select></span>
            </Field>
            <Field label={t.checkout.address} error={errs.address}><textarea className="inp" rows={3} autoComplete="street-address" value={f.address} onChange={set('address')} /></Field>
            <Field label={t.checkout.notes}><textarea className="inp" rows={2} value={f.notes} onChange={set('notes')} /></Field>
          </fieldset>
          <fieldset><legend><i>3</i>{t.checkout.payment}</legend>
            <div className="ck-pay">
              {PAYMENT_OPTIONS.map((m) => (
                <label key={m} className={`ck-opt ${f.payment === m ? 'on' : ''}`}>
                  <input type="radio" name="pay" checked={f.payment === m} onChange={() => setF({ ...f, payment: m })} />
                  <Icon n={m === 'cod' ? 'cash' : 'lock'} size={22} />
                  <span><strong>{t.checkout[m]}</strong><small>{t.checkout[`${m}Sub`]}</small></span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <aside className="ck-sum ck-sticky">
          <h2>{t.checkout.summary}</h2>
          {summaryFor(couponSlot)}
          {(apiErr || Object.keys(errs).some((k) => errs[k])) && <p className="ck-err">{apiErr || t.checkout.fix}</p>}
          <button className="btn btn-block" disabled={busy}>{placeLabel}</button>
        </aside>
        <div className="ck-paybar"><button className="btn btn-block" disabled={busy}>{placeLabel}</button></div>
      </form>
    </div>
  );
}

export function PolicyView({ slug }) {
  const { L, lang } = useApp();
  const pol = policies[slug];
  if (!pol) return <div className="page wrap empty-state big"><h1 className="h-xl">404</h1></div>;
  return (
    <div className="page wrap narrow-wide">
      <h1 className="mega-sm">{L(pol.title)}</h1>
      <div className="copy">{pol.body[lang].map((x, i) => <p key={i}>{x}</p>)}</div>
    </div>
  );
}
