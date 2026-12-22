'use client';
/**
 * Customer account (/account) and order tracking (/track).
 *
 * Everything comes from the backend: profile, addresses, orders, order details (status timeline,
 * tracking, notes the team marked "Visible to customer"). See lib/account.js.
 */
import Link from '@/components/Link';
import { useState, useEffect, useCallback } from 'react';
import { useApp } from './Providers';
import { Icon } from './Chrome';
import {
  getSession, clearSession, login, register, forgotPassword, resetPassword, verifyEmail, resendVerify,
  getMe, updateMe, changePassword, getAddresses, saveAddress, makeDefaultAddress, deleteAddress,
  getOrders, getOrder, trackOrder,
} from '@/lib/account';
import { statusOf, statusLabel, stepIndex, ORDER_STEPS, ORDER_STOPPED, PAYMENT_METHOD, PAYMENT_STATUS } from '@/lib/orderStatus';

/* ───────── helpers ───────── */

function useLang() {
  const { lang } = useApp();
  const ar = lang === 'ar';
  return { ar, x: (en, a) => (ar ? a : en) };
}

const fmtDate = (d, ar, time = false) => {
  const v = new Date(d || '');
  if (Number.isNaN(v.getTime())) return '';
  return v.toLocaleDateString(ar ? 'ar-AE' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', ...(time ? { hour: 'numeric', minute: '2-digit' } : {}),
  });
};

/** Query string helpers (client only). */
const getParam = (k) => (typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get(k));
function setParams(next) {
  const u = new URL(window.location.href);
  Object.entries(next).forEach(([k, v]) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k)));
  window.history.replaceState(null, '', u.pathname + u.search);
}

function Field({ label, error, hint, children }) {
  return (
    <label className={`fld ${error ? 'err' : ''}`}>
      <span>{label}</span>
      {children}
      {hint && <small className="ck-hint">{hint}</small>}
      {error && <em>{error}</em>}
    </label>
  );
}

function PasswordInput({ value, onChange, autoComplete = 'current-password', ...rest }) {
  const { x } = useLang();
  const [show, setShow] = useState(false);
  return (
    <span className="acx-pw">
      <input className="inp" type={show ? 'text' : 'password'} autoComplete={autoComplete} value={value} onChange={onChange} {...rest} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? x('Hide password', 'إخفاء كلمة المرور') : x('Show password', 'إظهار كلمة المرور')}>
        {show ? x('Hide', 'إخفاء') : x('Show', 'إظهار')}
      </button>
    </span>
  );
}

export function StatusBadge({ status }) {
  const { ar } = useLang();
  return <span className={`ac-badge acx-tone-${statusOf(status).tone}`}>{statusLabel(status, ar)}</span>;
}

/* ───────── Order detail (account + tracking) ───────── */

function Progress({ status }) {
  const { ar, x } = useLang();
  if (ORDER_STOPPED.includes(status)) {
    return <div className="acx-stopped"><strong>{statusLabel(status, ar)}</strong><span>{ar ? statusOf(status).hint.ar : statusOf(status).hint.en}</span></div>;
  }
  const at = stepIndex(status);
  return (
    <ol className="acx-steps" aria-label={x('Order progress', 'مراحل الطلب')}>
      {ORDER_STEPS.map((s, i) => (
        <li key={s} className={i < at ? 'done' : i === at ? 'now' : ''}>
          <i>{i <= at ? <Icon n="check" size={12} /> : null}</i>
          <span>{statusLabel(s, ar)}</span>
        </li>
      ))}
    </ol>
  );
}

export function OrderDetail({ order: o, onBack, backLabel }) {
  const { money, settings } = useApp();
  const { ar, x } = useLang();
  const st = statusOf(o.status);
  const wa = String(settings?.whatsapp_number || '').replace(/\D/g, '');
  const waText = encodeURIComponent(x(`Hello, I have a question about my order ${o.order_number}.`, `مرحباً، لدي سؤال عن طلبي ${o.order_number}.`));
  const messages = [
    ...o.notes.map((n) => ({ text: n.note, at: n.at })),
    ...o.timeline.filter((t) => t.note).map((t) => ({ text: t.note, at: t.at, status: t.status })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at));
  const name = (i) => (ar && i.name_ar) || i.name;
  const due = o.payment_method === 'cash_on_delivery' && !ORDER_STOPPED.includes(o.status) && o.status !== 'delivered' ? o.total - o.paid : 0;
  const pay = PAYMENT_METHOD[o.payment_method];
  const payStatus = PAYMENT_STATUS[o.payment_status];
  const eta = o.tracking?.eta ? fmtDate(o.tracking.eta, ar) : '';

  return (
    <article className="acx-od">
      {onBack && (
        <button type="button" className="acx-back" onClick={onBack}>
          <span className="acx-flip"><Icon n="arrow" size={16} /></span>{backLabel || x('All orders', 'كل الطلبات')}
        </button>
      )}
      <header className="acx-od-head">
        <div>
          <p className="ck-kicker">{x('Order', 'طلب')}</p>
          <h2 dir="ltr">{o.order_number}</h2>
          <p className="acx-muted">{x('Placed on', 'تاريخ الطلب')} {fmtDate(o.created_at, ar)}</p>
        </div>
        <StatusBadge status={o.status} />
      </header>

      <section className="acx-card acx-status">
        <p className="acx-status-hint">{ar ? st.hint.ar : st.hint.en}{eta && o.status === 'shipped' ? ` ${x('Expected', 'الوصول المتوقع')}: ${eta}.` : ''}</p>
        <Progress status={o.status} />
      </section>

      {o.tracking && (
        <section className="acx-card acx-track">
          <h3>{x('Delivery tracking', 'تتبع التوصيل')}</h3>
          <dl>
            {o.tracking.carrier && <div><dt>{x('Courier', 'شركة التوصيل')}</dt><dd>{o.tracking.carrier}</dd></div>}
            {o.tracking.number && <div><dt>{x('Tracking number', 'رقم التتبع')}</dt><dd dir="ltr">{o.tracking.number}</dd></div>}
            {eta && <div><dt>{x('Expected', 'الوصول المتوقع')}</dt><dd>{eta}</dd></div>}
          </dl>
          {o.tracking.url && <a className="btn" href={o.tracking.url} target="_blank" rel="noopener noreferrer">{x('Track your delivery', 'تتبع شحنتك')}</a>}
        </section>
      )}

      {messages.length > 0 && (
        <section className="acx-card acx-msgs">
          <h3>{x('Updates from us', 'رسائل منا')}</h3>
          <ul>
            {messages.map((m, i) => (
              <li key={i}><p>{m.text}</p><small>{fmtDate(m.at, ar, true)}{m.status ? ` · ${statusLabel(m.status, ar)}` : ''}</small></li>
            ))}
          </ul>
        </section>
      )}

      <div className="acx-od-grid">
        <section className="acx-card">
          <h3>{x('Items', 'المنتجات')}</h3>
          <ul className="acx-items">
            {o.items.map((i, k) => (
              <li key={k}>
                <span className="acx-thumb">{i.image ? <img src={i.image} alt="" loading="lazy" /> : null}</span>
                <span className="acx-item-t">
                  {i.slug ? <Link href={`/fragrance/${i.slug}`}>{name(i)}</Link> : <strong>{name(i)}</strong>}
                  <small>{[i.size && !/^(standard|set|default)$/i.test(i.size) ? i.size : null, `${x('Qty', 'الكمية')} ${i.qty}`].filter(Boolean).join(' · ')}</small>
                  {Array.isArray(i.contents) && i.contents.length > 0 && (
                    <small>{i.contents.map((c) => `${(ar && c.name_ar) || c.name}${c.box ? '' : ` (${c.size})`}`).join(ar ? '، ' : ', ')}</small>
                  )}
                </span>
                <span className="acx-item-p">{i.total > 0 ? money(i.total) : x('Free', 'مجاناً')}</span>
              </li>
            ))}
          </ul>
          <dl className="acx-totals">
            <div><dt>{x('Subtotal', 'المجموع الفرعي')}</dt><dd>{money(o.subtotal)}</dd></div>
            {o.discount > 0 && <div><dt>{o.coupon ? `${x('Coupon', 'القسيمة')} ${o.coupon}` : x('Discount', 'الخصم')}</dt><dd>−{money(o.discount)}</dd></div>}
            <div><dt>{x('Delivery', 'التوصيل')}</dt><dd>{o.shipping_fee > 0 ? money(o.shipping_fee) : x('Free', 'مجاني')}</dd></div>
            {o.tax > 0 && <div><dt>{x('VAT', 'ضريبة القيمة المضافة')}{o.tax_percentage ? ` (${o.tax_percentage}%)` : ''}</dt><dd>{money(o.tax)}</dd></div>}
            <div className="acx-total"><dt>{x('Total', 'الإجمالي')}</dt><dd>{money(o.total)}</dd></div>
            {o.refunded > 0 && <div><dt>{x('Refunded', 'المبلغ المسترد')}</dt><dd>{money(o.refunded)}</dd></div>}
          </dl>
        </section>

        <aside className="acx-od-side">
          {o.address && (
            <section className="acx-card">
              <h3>{x('Delivery address', 'عنوان التوصيل')}</h3>
              <p className="acx-addr">
                {o.address.name}<br />{o.address.line}{o.address.line2 ? <><br />{o.address.line2}</> : null}
                <br />{[o.address.city, o.address.emirate !== o.address.city ? o.address.emirate : null].filter(Boolean).join(', ')}
                {o.address.phone && <><br /><bdi dir="ltr">{o.address.phone}</bdi></>}
              </p>
            </section>
          )}
          <section className="acx-card">
            <h3>{x('Payment', 'الدفع')}</h3>
            <p className="acx-addr">
              {pay ? (ar ? pay.ar : pay.en) : o.payment_method}
              {payStatus && <><br /><span className="acx-muted">{ar ? payStatus.ar : payStatus.en}</span></>}
              {due > 0 && <><br /><strong>{x(`${money(due)} to pay on delivery`, `${money(due)} تُدفع عند الاستلام`)}</strong></>}
            </p>
          </section>
          <section className="acx-card">
            <h3>{x('History', 'السجل')}</h3>
            <ol className="acx-timeline">
              {[...o.timeline].reverse().map((t, i) => (
                <li key={i}><strong>{statusLabel(t.status, ar)}</strong><small>{fmtDate(t.at, ar, true)}</small></li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      <section className="acx-help-row">
        <p>{x('Questions about this order?', 'أسئلة حول هذا الطلب؟')}</p>
        <div>
          {wa && <a className="btn btn-line" href={`https://wa.me/${wa}?text=${waText}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          <Link className="btn btn-line" href="/contact">{x('Contact us', 'تواصل معنا')}</Link>
        </div>
      </section>
    </article>
  );
}

/* ───────── Orders list ───────── */

function OrderRow({ o, onOpen }) {
  const { money } = useApp();
  const { ar, x } = useLang();
  const count = o.items.reduce((n, i) => n + i.qty, 0);
  return (
    <button type="button" className="acx-orow" onClick={() => onOpen(o.order_number)}>
      <span className="acx-othumbs">
        {o.items.slice(0, 3).map((i, k) => <span key={k} className="acx-thumb">{i.image ? <img src={i.image} alt="" loading="lazy" /> : null}</span>)}
        {o.items.length > 3 && <span className="acx-thumb acx-more">+{o.items.length - 3}</span>}
      </span>
      <span className="acx-ometa">
        <strong dir="ltr">{o.order_number}</strong>
        <small>{fmtDate(o.created_at, ar)} · {count} {count === 1 ? x('item', 'منتج') : x('items', 'منتجات')}</small>
      </span>
      <StatusBadge status={o.status} />
      <strong className="acx-oamt">{money(o.total)}</strong>
      <span className="acx-ogo" aria-hidden="true"><Icon n="chev" size={16} /></span>
    </button>
  );
}

/* ───────── Dashboard sections ───────── */

const EMPTY_ADDR = { id: null, label: '', name: '', phone: '', emirate: 1, line: '', is_default: false };

function Addresses({ me }) {
  const { t, notify } = useApp();
  const { x } = useLang();
  const [list, setList] = useState(null);
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { getAddresses().then(setList).catch((e) => setError(e.message)); }, []);
  const run = async (fn, msg) => {
    setBusy(true); setError('');
    try { setList(await fn()); if (msg) notify(msg); setEdit(null); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  if (!list) return <p className="acx-muted">{error || x('Loading…', 'جارٍ التحميل…')}</p>;
  return (
    <section className="ac-sec">
      <h2>{x('Delivery addresses', 'عناوين التوصيل')}</h2>
      {!edit && (
        <>
          {list.length ? (
            <div className="ac-addrs">
              {list.map((a) => (
                <div className={`ac-addr ${a.is_default ? 'def' : ''}`} key={a.id}>
                  {a.is_default && <span className="ac-tag">{x('Default', 'الافتراضي')}</span>}
                  <strong>{a.label || a.name}</strong>
                  <p>{a.name}<br />{a.line}, {t.emirates[a.emirate]}{a.phone && <><br /><bdi dir="ltr">{a.phone}</bdi></>}</p>
                  <div className="ac-acts">
                    <button type="button" className="ac-link" onClick={() => setEdit(a)}>{x('Edit', 'تعديل')}</button>
                    {!a.is_default && <button type="button" className="ac-link" disabled={busy} onClick={() => run(() => makeDefaultAddress(a.id))}>{x('Make default', 'اجعله افتراضياً')}</button>}
                    <button type="button" className="ac-link" disabled={busy} onClick={() => run(() => deleteAddress(a.id), x('Address removed', 'تم حذف العنوان'))}>{x('Remove', 'حذف')}</button>
                  </div>
                </div>
              ))}
            </div>
          ) : <div className="ac-none"><p>{x('No saved addresses yet.', 'لا توجد عناوين محفوظة بعد.')}</p></div>}
          {list.length < 10 && (
            <button type="button" className="btn btn-line ac-add" onClick={() => setEdit({ ...EMPTY_ADDR, name: me.name, phone: me.phone })}>{x('Add an address', 'إضافة عنوان')}</button>
          )}
        </>
      )}
      {edit && (
        <form className="ac-form ac-aform" onSubmit={(e) => { e.preventDefault(); run(() => saveAddress(edit), x('Address saved', 'تم حفظ العنوان')); }}>
          <Field label={x('Label (e.g. Home, Office)', 'التسمية (مثل: المنزل، العمل)')}><input className="inp" maxLength={60} value={edit.label || ''} onChange={(e) => setEdit({ ...edit, label: e.target.value })} /></Field>
          <div className="ck-row2">
            <Field label={t.checkout.name}><input className="inp" required minLength={2} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label={t.checkout.phone}><input className="inp" dir="ltr" inputMode="tel" placeholder="+971 5X XXX XXXX" value={edit.phone || ''} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
          </div>
          <Field label={x('Emirate', 'الإمارة')}><span className="ck-select"><select className="inp" value={edit.emirate} onChange={(e) => setEdit({ ...edit, emirate: +e.target.value })}>{t.emirates.map((em, i) => <option key={i} value={i}>{em}</option>)}</select></span></Field>
          <Field label={t.checkout.address}><textarea className="inp" rows={3} required minLength={5} value={edit.line} onChange={(e) => setEdit({ ...edit, line: e.target.value })} /></Field>
          <label className="ac-check"><input type="checkbox" checked={!!edit.is_default} onChange={(e) => setEdit({ ...edit, is_default: e.target.checked })} />{x('Use as my default address', 'استخدمه كعنوان افتراضي')}</label>
          {error && <p className="ck-err">{error}</p>}
          <div className="ac-acts">
            <button className="btn" disabled={busy}>{busy ? x('Saving…', 'جارٍ الحفظ…') : x('Save address', 'حفظ العنوان')}</button>
            <button type="button" className="btn btn-line" onClick={() => { setEdit(null); setError(''); }}>{x('Cancel', 'إلغاء')}</button>
          </div>
        </form>
      )}
      {!edit && error && <p className="ck-err">{error}</p>}
      <p className="ac-foot">{x('Your default address is filled in for you at checkout.', 'يتم تعبئة عنوانك الافتراضي تلقائياً عند إتمام الطلب.')}</p>
    </section>
  );
}

function Profile({ me, setMe }) {
  const { t, notify } = useApp();
  const { ar, x } = useLang();
  const [f, setF] = useState({ name: me.name, phone: me.phone || '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError('');
    try { setMe(await updateMe({ name: f.name.trim(), phone: f.phone.trim() })); notify(x('Your details are saved', 'تم حفظ بياناتك')); } catch (err) { setError(err.message); }
    setBusy(false);
  };
  return (
    <section className="ac-sec">
      <h2>{x('Your details', 'بياناتك')}</h2>
      <form className="ac-form ac-pform" onSubmit={save}>
        <Field label={t.account.name}><input className="inp" required minLength={2} autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label={t.account.email} hint={x('To change your email, please contact us.', 'لتغيير بريدك الإلكتروني، يرجى التواصل معنا.')}>
          <span className="acx-ro"><bdi dir="ltr">{me.email}</bdi>{me.email_verified ? <em className="acx-ok"><Icon n="check" size={12} />{x('Verified', 'موثّق')}</em> : <em className="acx-warn">{x('Not verified', 'غير موثّق')}</em>}</span>
        </Field>
        <Field label={t.checkout.phone}><input className="inp" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="+971 5X XXX XXXX" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        {error && <p className="ck-err">{error}</p>}
        <div className="ac-acts"><button className="btn" disabled={busy}>{busy ? x('Saving…', 'جارٍ الحفظ…') : x('Save changes', 'حفظ التغييرات')}</button></div>
      </form>
      <p className="ac-foot">{x('Member since', 'عضو منذ')} {fmtDate(me.created_at, ar)}</p>
    </section>
  );
}

function Security() {
  const { notify } = useApp();
  const { x } = useLang();
  const [f, setF] = useState({ cur: '', next: '', again: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (e) => {
    e.preventDefault(); setError('');
    if (f.next.length < 8) return setError(x('Your new password needs at least 8 characters.', 'يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل.'));
    if (f.next !== f.again) return setError(x('The new passwords do not match.', 'كلمتا المرور الجديدتان غير متطابقتين.'));
    setBusy(true);
    try {
      await changePassword(f.cur, f.next);
      setF({ cur: '', next: '', again: '' });
      notify(x('Password changed', 'تم تغيير كلمة المرور'));
    } catch (err) { setError(err.message); }
    setBusy(false);
  };
  return (
    <section className="ac-sec">
      <h2>{x('Password', 'كلمة المرور')}</h2>
      <form className="ac-form ac-pform" onSubmit={save}>
        <Field label={x('Current password', 'كلمة المرور الحالية')}><PasswordInput required value={f.cur} onChange={(e) => setF({ ...f, cur: e.target.value })} /></Field>
        <Field label={x('New password', 'كلمة المرور الجديدة')} hint={x('At least 8 characters.', '8 أحرف على الأقل.')}><PasswordInput required autoComplete="new-password" minLength={8} value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
        <Field label={x('Confirm new password', 'تأكيد كلمة المرور الجديدة')}><PasswordInput required autoComplete="new-password" value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} /></Field>
        {error && <p className="ck-err">{error}</p>}
        <div className="ac-acts"><button className="btn" disabled={busy}>{busy ? x('Saving…', 'جارٍ الحفظ…') : x('Change password', 'تغيير كلمة المرور')}</button></div>
      </form>
      <p className="ac-foot">{x('Changing your password signs you out on your other devices.', 'تغيير كلمة المرور يسجّل خروجك من أجهزتك الأخرى.')}</p>
    </section>
  );
}

function Help() {
  const { settings } = useApp();
  const { x } = useLang();
  const wa = String(settings?.whatsapp_number || '').replace(/\D/g, '');
  return (
    <section className="ac-sec">
      <h2>{x('Need a hand?', 'تحتاج مساعدة؟')}</h2>
      <div className="ac-help">
        <Link href="/contact"><strong>{x('Contact us', 'تواصل معنا')}</strong><span>{x('Questions about an order or a fragrance.', 'أسئلة حول طلب أو عطر.')}</span></Link>
        {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer"><strong>WhatsApp</strong><span>{x('Message us directly.', 'راسلنا مباشرة.')}</span></a>}
        <Link href="/track"><strong>{x('Track an order', 'تتبع طلباً')}</strong><span>{x('With an order number, for orders placed as a guest.', 'برقم الطلب، للطلبات التي تمت كزائر.')}</span></Link>
        <Link href="/policies/shipping"><strong>{x('Shipping & delivery', 'الشحن والتوصيل')}</strong><span>{x('Times, fees and coverage.', 'المدة والرسوم والتغطية.')}</span></Link>
        <Link href="/policies/refund"><strong>{x('Returns & refunds', 'الإرجاع والاسترداد')}</strong><span>{x('How a return or an exchange works.', 'كيف يتم الإرجاع أو الاستبدال.')}</span></Link>
      </div>
    </section>
  );
}

function VerifyBanner({ me }) {
  const { notify } = useApp();
  const { x } = useLang();
  const [busy, setBusy] = useState(false);
  if (me.email_verified) return null;
  const resend = async () => {
    setBusy(true);
    try { await resendVerify(); notify(x('Email sent. Please check your inbox.', 'تم الإرسال. يرجى التحقق من بريدك.')); } catch (e) { notify(e.message); }
    setBusy(false);
  };
  return (
    <div className="acx-banner">
      <div>
        <strong>{x('Please confirm your email', 'يرجى تأكيد بريدك الإلكتروني')}</strong>
        <p>{x(`We sent a link to ${me.email}. Once confirmed, orders you placed as a guest with this email also appear here.`, `أرسلنا رابطاً إلى ${me.email}. بعد التأكيد، ستظهر هنا أيضاً الطلبات التي أجريتها كزائر بهذا البريد.`)}</p>
      </div>
      <button type="button" className="btn btn-line" disabled={busy} onClick={resend}>{x('Send again', 'إعادة الإرسال')}</button>
    </div>
  );
}

/* ───────── Dashboard ───────── */

const TABS = ['overview', 'orders', 'addresses', 'profile', 'security', 'help'];

function Dashboard({ session, onSignOut }) {
  const { t, money } = useApp();
  const { x } = useLang();
  const [me, setMe] = useState(session.user);
  const [tab, setTab] = useState(() => (TABS.includes(getParam('tab')) ? getParam('tab') : getParam('order') ? 'orders' : 'overview'));
  const [orders, setOrders] = useState(null);
  const [ordersErr, setOrdersErr] = useState('');
  const [openNo, setOpenNo] = useState(getParam('order'));
  const [detail, setDetail] = useState(null);
  const [detailErr, setDetailErr] = useState('');

  const loadOrders = useCallback(() => {
    setOrdersErr('');
    getOrders().then(setOrders).catch((e) => { setOrdersErr(e.message); setOrders([]); });
  }, []);
  useEffect(() => { getMe().then(setMe).catch(() => {}); loadOrders(); }, [loadOrders]);
  useEffect(() => {
    setDetail(null); setDetailErr('');
    if (openNo) getOrder(openNo).then(setDetail).catch((e) => setDetailErr(e.message));
  }, [openNo]);

  const go = (k) => { setTab(k); setOpenNo(null); setParams({ tab: k === 'overview' ? null : k, order: null }); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const openOrder = (n) => { setTab('orders'); setOpenNo(n); setParams({ tab: 'orders', order: n }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const live = (orders || []).filter((o) => !ORDER_STOPPED.includes(o.status));
  const active = live.filter((o) => o.status !== 'delivered');
  const spent = live.reduce((n, o) => n + o.total, 0);
  const labels = {
    overview: x('Overview', 'نظرة عامة'), orders: t.account.orders, addresses: x('Addresses', 'العناوين'),
    profile: x('Your details', 'بياناتك'), security: x('Password', 'كلمة المرور'), help: x('Help', 'المساعدة'),
  };

  return (
    <div className="ck ac acx">
      <div className="ac-hero">
        <div>
          <p className="ck-kicker">{t.account.welcome}</p>
          <h1>{me.name}</h1>
          <p className="ac-mail"><bdi dir="ltr">{me.email}</bdi></p>
        </div>
        <button type="button" className="btn btn-line" onClick={onSignOut}>{t.account.logout}</button>
      </div>

      <div className="acx-layout">
        <nav className="acx-nav" aria-label={x('Account sections', 'أقسام الحساب')}>
          {TABS.map((k) => (
            <button type="button" key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
              {labels[k]}{k === 'orders' && active.length > 0 && <b>{active.length}</b>}
            </button>
          ))}
        </nav>

        <div className="acx-main">
          <VerifyBanner me={me} />

          {tab === 'overview' && (
            <section className="ac-sec">
              <div className="ac-stats">
                <div><small>{x('Orders', 'الطلبات')}</small><strong>{orders ? orders.length : '…'}</strong></div>
                <div><small>{x('In progress', 'قيد التنفيذ')}</small><strong>{orders ? active.length : '…'}</strong></div>
                <div><small>{x('Total spent', 'إجمالي المشتريات')}</small><strong>{orders ? money(spent) : '…'}</strong></div>
                <div><small>{x('Member since', 'عضو منذ')}</small><strong>{new Date(me.created_at).getFullYear() || '—'}</strong></div>
              </div>
              <h2>{active.length ? x('In progress', 'قيد التنفيذ') : x('Latest order', 'آخر طلب')}</h2>
              {orders === null ? <p className="acx-muted">{x('Loading…', 'جارٍ التحميل…')}</p>
                : (active.length ? active : orders.slice(0, 1)).length ? (
                  <div className="acx-olist">{(active.length ? active.slice(0, 3) : orders.slice(0, 1)).map((o) => <OrderRow key={o.order_number} o={o} onOpen={openOrder} />)}</div>
                ) : (
                  <div className="ac-none"><p>{t.account.noOrders}</p><Link href="/shop" className="btn">{t.cart.continue}</Link></div>
                )}
              <div className="ac-quick">
                <Link href="/shop">{x('Continue shopping', 'متابعة التسوق')}</Link>
                <Link href="/atelier">{x('Find your scent', 'اكتشف عطرك')}</Link>
                <button type="button" onClick={() => go('addresses')}>{x('Manage addresses', 'إدارة العناوين')}</button>
              </div>
            </section>
          )}

          {tab === 'orders' && !openNo && (
            <section className="ac-sec">
              <h2>{t.account.orders}</h2>
              {orders === null ? <p className="acx-muted">{x('Loading…', 'جارٍ التحميل…')}</p>
                : orders.length ? <div className="acx-olist">{orders.map((o) => <OrderRow key={o.order_number} o={o} onOpen={openOrder} />)}</div>
                  : <div className="ac-none"><p>{t.account.noOrders}</p><Link href="/shop" className="btn">{t.cart.continue}</Link></div>}
              {ordersErr && <p className="ck-err">{ordersErr}</p>}
              <p className="ac-foot">
                {me.email_verified
                  ? x('Orders placed with this email appear here, including those placed as a guest.', 'تظهر هنا الطلبات التي تمت بهذا البريد، بما فيها الطلبات كزائر.')
                  : x('Orders placed while signed in appear here. Confirm your email to also see orders placed as a guest.', 'تظهر هنا الطلبات التي تمت أثناء تسجيل الدخول. أكّد بريدك لرؤية طلباتك كزائر أيضاً.')}
              </p>
            </section>
          )}

          {tab === 'orders' && openNo && (
            detail ? <OrderDetail order={detail} onBack={() => go('orders')} />
              : <section className="ac-sec"><p className={detailErr ? 'ck-err' : 'acx-muted'}>{detailErr || x('Loading your order…', 'جارٍ تحميل طلبك…')}</p>{detailErr && <button type="button" className="btn btn-line" onClick={() => go('orders')}>{x('All orders', 'كل الطلبات')}</button>}</section>
          )}

          {tab === 'addresses' && <Addresses me={me} />}
          {tab === 'profile' && <Profile me={me} setMe={setMe} />}
          {tab === 'security' && <Security />}
          {tab === 'help' && <Help />}
        </div>
      </div>
    </div>
  );
}

/* ───────── Sign in / create account / forgot / reset ───────── */

function AuthCard({ onSignedIn, notice }) {
  const { t } = useApp();
  const { ar, x } = useLang();
  const [mode, setMode] = useState(() => (getParam('reset') ? 'reset' : 'login'));
  const [f, setF] = useState({ name: '', email: '', password: '', again: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setError(''); };
  const switchTo = (m) => { setMode(m); setError(''); setInfo(''); };

  useEffect(() => {
    if (notice?.ok) setInfo(notice.text);
    else if (notice) setError(notice.text);
  }, [notice]);

  const submit = async (e) => {
    e.preventDefault(); setError(''); setInfo('');
    if ((mode === 'register' || mode === 'reset') && f.password.length < 8) return setError(x('Your password needs at least 8 characters.', 'يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.'));
    if (mode === 'reset' && f.password !== f.again) return setError(x('The passwords do not match.', 'كلمتا المرور غير متطابقتين.'));
    setBusy(true);
    try {
      if (mode === 'login') onSignedIn(await login({ email: f.email, password: f.password }));
      else if (mode === 'register') onSignedIn(await register({ name: f.name, email: f.email, password: f.password, lang: ar ? 'ar' : 'en' }));
      else if (mode === 'forgot') {
        await forgotPassword(f.email, ar ? 'ar' : 'en');
        setInfo(x('If an account exists for this email, we have sent a link to reset your password. It works for one hour.', 'إذا كان هناك حساب بهذا البريد، فقد أرسلنا رابطاً لإعادة تعيين كلمة المرور. الرابط صالح لساعة واحدة.'));
      } else if (mode === 'reset') {
        const s = await resetPassword(getParam('reset'), f.password);
        setParams({ reset: null });
        onSignedIn(s);
      }
    } catch (err) {
      setError(err.message || t.account.error);
    }
    setBusy(false);
  };

  const title = { login: t.account.login, register: t.account.register, forgot: x('Forgot your password?', 'نسيت كلمة المرور؟'), reset: x('Choose a new password', 'اختر كلمة مرور جديدة') }[mode];
  return (
    <div className="ck ac-auth">
      <div className="ac-card">
        <h1>{mode === 'login' || mode === 'register' ? t.account.title : title}</h1>
        <p className="ck-lead">
          {mode === 'forgot' ? x('Enter your email and we will send you a link to choose a new password.', 'أدخل بريدك وسنرسل لك رابطاً لاختيار كلمة مرور جديدة.')
            : mode === 'reset' ? x('Choose a new password for your account.', 'اختر كلمة مرور جديدة لحسابك.')
              : x('Track your orders, save your addresses and check out faster.', 'تابع طلباتك، احفظ عناوينك وأكمل الشراء بسرعة.')}
        </p>
        {(mode === 'login' || mode === 'register') && (
          <div className="ac-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'on' : ''} onClick={() => switchTo('login')}>{t.account.login}</button>
            <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => switchTo('register')}>{t.account.register}</button>
          </div>
        )}
        <form className="ac-form" onSubmit={submit} noValidate={false}>
          {mode === 'register' && <Field label={t.account.name}><input className="inp" required minLength={2} autoComplete="name" value={f.name} onChange={set('name')} /></Field>}
          {mode !== 'reset' && <Field label={t.account.email}><input type="email" className="inp" required autoComplete="email" dir="ltr" value={f.email} onChange={set('email')} /></Field>}
          {mode !== 'forgot' && (
            <Field label={mode === 'reset' ? x('New password', 'كلمة المرور الجديدة') : t.account.password} hint={mode !== 'login' ? x('At least 8 characters.', '8 أحرف على الأقل.') : undefined}>
              <PasswordInput required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={set('password')} />
            </Field>
          )}
          {mode === 'reset' && <Field label={x('Confirm new password', 'تأكيد كلمة المرور الجديدة')}><PasswordInput required autoComplete="new-password" value={f.again} onChange={set('again')} /></Field>}
          {mode === 'login' && <button type="button" className="acx-forgot" onClick={() => switchTo('forgot')}>{x('Forgot your password?', 'نسيت كلمة المرور؟')}</button>}
          {error && <p className="ck-err">{error}</p>}
          {info && <p className="acx-info">{info}</p>}
          <button className="btn btn-block" disabled={busy}>
            {busy ? x('One moment…', 'لحظة…') : mode === 'forgot' ? x('Send reset link', 'إرسال الرابط') : mode === 'reset' ? x('Save and sign in', 'حفظ وتسجيل الدخول') : title}
          </button>
          {(mode === 'forgot' || mode === 'reset') && <button type="button" className="acx-forgot" onClick={() => { setParams({ reset: null }); switchTo('login'); }}>{x('Back to sign in', 'العودة لتسجيل الدخول')}</button>}
        </form>
        <p className="acx-guest">{x('Ordered without an account?', 'طلبت بدون حساب؟')} <Link href="/track">{x('Track your order', 'تتبع طلبك')}</Link></p>
      </div>
    </div>
  );
}

export function AccountView() {
  const { notify } = useApp();
  const { x } = useLang();
  const [session, setSession] = useState(undefined); // undefined = not read yet
  const [notice, setNotice] = useState(null);
  const [version, setVersion] = useState(0); // remounts the dashboard after the email is confirmed
  useEffect(() => {
    const read = () => setSession(getSession());
    read();
    window.addEventListener('aly-session', read);
    return () => window.removeEventListener('aly-session', read);
  }, []);
  // Email confirmation link (?verify=...): handled whether or not someone is signed in on this browser
  useEffect(() => {
    const v = getParam('verify');
    if (!v) return;
    setParams({ verify: null });
    verifyEmail(v)
      .then(async () => {
        if (getSession()) {
          await getMe().catch(() => {});
          setVersion((n) => n + 1);
          notify(x('Thank you, your email is confirmed.', 'شكراً، تم تأكيد بريدك.'));
        } else {
          setNotice({ ok: true, text: x('Thank you, your email is confirmed. Please sign in.', 'شكراً، تم تأكيد بريدك. يرجى تسجيل الدخول.') });
        }
      })
      .catch((e) => (getSession() ? notify(e.message) : setNotice({ ok: false, text: e.message })));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (session === undefined) return <div className="ck ac-auth" />;
  if (!session) return <AuthCard notice={notice} onSignedIn={() => setSession(getSession())} />;
  return <Dashboard key={`${session.user.id}-${version}`} session={getSession() || session} onSignOut={() => { clearSession(); setParams({ tab: null, order: null }); }} />;
}

/* ───────── Public order tracking ───────── */

export function TrackView() {
  const { x } = useLang();
  const [f, setF] = useState({ order: '', contact: '' });
  const [order, setOrder] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const n = getParam('order');
    if (n) setF((p) => ({ ...p, order: n }));
    setSignedIn(Boolean(getSession()));
  }, []);
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { setOrder(await trackOrder(f.order, f.contact)); window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { setError(err.message); }
    setBusy(false);
  };
  if (order) {
    return (
      <div className="ck ac acx acx-trackpage">
        <OrderDetail order={order} onBack={() => setOrder(null)} backLabel={x('Track another order', 'تتبع طلباً آخر')} />
      </div>
    );
  }
  return (
    <div className="ck ac-auth">
      <div className="ac-card">
        <h1>{x('Track your order', 'تتبع طلبك')}</h1>
        <p className="ck-lead">{x('Enter your order number and the email or mobile number you used at checkout.', 'أدخل رقم الطلب والبريد الإلكتروني أو رقم الجوال المستخدم عند الطلب.')}</p>
        <form className="ac-form" onSubmit={submit}>
          <Field label={x('Order number', 'رقم الطلب')} hint={x('In your confirmation email, e.g. AL-1001', 'في رسالة التأكيد، مثال: AL-1001')}>
            <input className="inp" required dir="ltr" autoComplete="off" spellCheck={false} value={f.order} onChange={(e) => setF({ ...f, order: e.target.value.toUpperCase() })} />
          </Field>
          <Field label={x('Email or mobile number', 'البريد الإلكتروني أو رقم الجوال')}>
            <input className="inp" required dir="ltr" autoComplete="email" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} />
          </Field>
          {error && <p className="ck-err">{error}</p>}
          <button className="btn btn-block" disabled={busy}>{busy ? x('Looking…', 'جارٍ البحث…') : x('Find my order', 'ابحث عن طلبي')}</button>
        </form>
        <p className="acx-guest">
          {signedIn
            ? <Link href="/account?tab=orders">{x('See all your orders', 'شاهد جميع طلباتك')}</Link>
            : <>{x('Have an account?', 'لديك حساب؟')} <Link href="/account">{x('Sign in to see all your orders', 'سجّل الدخول لرؤية جميع طلباتك')}</Link></>}
        </p>
      </div>
    </div>
  );
}
