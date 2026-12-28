'use client';

/**
 * HOMEPAGE (perfume-focused, 2026-12). Every section below the hero is edited in
 * Admin > Storefront > Homepage (setting `home_sections`, defaults in lib/homeSections.js):
 *   1 Hero slides (Admin > Storefront > Hero)        dark
 *   2 Trust line                                      thin
 *   3 The collection: perfume carousel                sand
 *   4 Bands: Discovery Set, Travel Set, Atelier       light, image and text alternating
 *   5 The ALAYNAA'S Way: four photo tiles             dark
 *   6 In their words: one quote at a time             light
 *   7 The journal                                     sand
 *   8 Sign-up                                         dark
 * Products, prices, reviews and guides are live data. The previous homepage (HomeView in StoreViews.jsx)
 * is kept for rollback.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/Link';
import { useApp, useTone } from './Providers';
import { Icon } from './Chrome';
import { Reveal } from './Reveal';
import HeroSlider from './HeroSlider';
import { buildHeroSlides } from '@/lib/hero';
import { variantOpen } from '@/lib/variants';
import { homeSections } from '@/lib/homeSections';
import { subscribeNewsletter } from '@/lib/api';

const T = (ar, en, arText) => (ar ? arText : en);
/** Bilingual field from the homepage setting: Arabic when present, else English */
const tx = (o, field, ar) => (ar && o?.[`${field}_ar`]) || o?.[`${field}_en`] || '';
const fam = (p, ar) => {
  const f = p.fragrance_family;
  const s = typeof f === 'object' && f ? (ar ? f.ar || f.en : f.en) : String(f || '');
  return s.split(' · ').slice(0, 2).join(' | ');
};
const v10 = (p) => (p.variants || []).find((v) => /10\s*ml/i.test(v.key || v.label));
const vBig = (p) => (p.variants || []).find((v) => !/10\s*ml/i.test(v.key || v.label));
const name = (p, ar) => (ar && p.name_ar && /[؀-ۿ]/.test(p.name_ar) ? p.name_ar : p.name);
/** Hover photo: the 10ml bottle (gallery file named "...10ml...") when uploaded, else the next gallery photo */
const photo10 = (p) => {
  const g = (p.gallery || []).filter((u) => u && u !== p.image);
  return g.find((u) => /10\s*-?ml/i.test(decodeURIComponent(String(u)))) || g[0];
};

function TrustLine({ reviews }) {
  const { lang, settings } = useApp();
  const ar = lang === 'ar';
  const days = String(settings?.delivery_days || '2 - 5').replace(/\s*-\s*/, '–');
  const items = [
    T(ar, `Delivered across the UAE in ${days} days`, `توصيل لكل الإمارات خلال ${days} أيام`),
    T(ar, 'Cash on delivery', 'الدفع عند الاستلام'),
    reviews?.summary?.count > 0 ? `★ ${reviews.summary.average.toFixed(1)} · ${reviews.summary.count} ${T(ar, 'reviews', 'تقييم')}` : null,
    T(ar, '5 free samples with the Scent Game', '5 عينات مجانية مع لعبة العطور'),
  ].filter(Boolean);
  return (
    <div className="hv-trust" aria-label={T(ar, 'Why shop with us', 'لماذا تتسوق معنا')}>
      <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>
    </div>
  );
}

function Card({ p }) {
  const { lang, money, addItem } = useApp();
  const ar = lang === 'ar';
  const big = vBig(p); const small = v10(p);
  const buy = [big, small].find((v) => v && variantOpen(v));
  const alt = photo10(p);
  // The first opening note and the first base note, with their small photos when the note has one
  const ni = p.note_items || {};
  const notes = (ni.top || ni.base ? [...(ni.top || []).slice(0, 1), ...(ni.base || []).slice(0, 1)]
    : [...(p.notes?.top || []).slice(0, 1), ...(p.notes?.base || []).slice(0, 1)].map((n) => ({ name: n })));
  return (
    <div className="hv-card" role="listitem">
      <Link href={`/fragrance/${p.slug}`} className="hv-card-link">
        <span className={`hv-card-img${alt ? ' has-alt' : ''}`}>
          {p.image && <Image src={p.image} alt={name(p, ar)} fill sizes="(max-width:700px) 70vw, 300px" />}
          {alt && <Image src={alt} alt="" fill sizes="(max-width:700px) 70vw, 300px" className="alt" />}
        </span>
        <span className="hv-fam">{fam(p, ar)}</span>
        <strong className="hv-card-name">{name(p, ar)}</strong>
        {notes.length > 0 && (
          <span className="hv-notes">
            {notes.map((n) => (
              <span key={n.name} className="hv-note">
                {n.image && <Image src={n.image} alt="" width={22} height={22} sizes="44px" />}
                {(ar && n.name_ar) || n.name}
              </span>
            ))}
          </span>
        )}
        <span className="hv-price">
          {big && variantOpen(big) ? `${big.label} ${money(big.price)}` : null}
          {big && variantOpen(big) && small ? <span className="hv-sep" aria-hidden="true"> | </span> : null}
          {small ? `${small.label} ${money(small.price)}` : (!big ? money(p.price) : null)}
        </span>
      </Link>
      {buy
        ? <button type="button" className="hv-card-buy" onClick={() => addItem(p, 1, buy)}>{T(ar, `Add ${buy.label} to bag`, `أضف ${buy.label} إلى الحقيبة`)}</button>
        : <span className="hv-card-buy off">{T(ar, 'Sold out', 'نفدت الكمية')}</span>}
    </div>
  );
}

function Collection({ perfumes, s }) {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const rail = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const check = () => {
    const el = rail.current; if (!el) return;
    const x = Math.abs(el.scrollLeft);
    setEdge({ start: x < 8, end: x + el.clientWidth >= el.scrollWidth - 8 });
  };
  useEffect(() => { check(); }, [perfumes.length]);
  // Slides on its own, one card every 4 seconds, back to the start at the end. It pauses while the
  // shopper hovers, touches or drags it, when it is off screen, and for reduced-motion settings.
  const paused = useRef(false);
  useEffect(() => {
    const el = rail.current;
    if (!el || perfumes.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let visible = false;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 });
    io.observe(el);
    const t = setInterval(() => {
      if (!visible || paused.current || document.hidden) return;
      const card = el.querySelector('.hv-card');
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
      const x = Math.abs(el.scrollLeft);
      if (x + el.clientWidth >= el.scrollWidth - 8) el.scrollTo({ left: 0, behavior: 'smooth' });
      else el.scrollBy({ left: ((card?.offsetWidth || 280) + gap) * (ar ? -1 : 1), behavior: 'smooth' });
    }, 4000);
    return () => { clearInterval(t); io.disconnect(); };
  }, [perfumes.length, ar]);
  // Mouse drag on desktop (touch screens already swipe natively)
  const drag = useRef(null);
  const onDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { x: e.clientX, left: rail.current.scrollLeft, moved: false };
  };
  const onMove = (e) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < 6) return;
    if (!d.moved) { d.moved = true; rail.current.classList.add('dragging'); }
    rail.current.scrollLeft = d.left - dx;
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    if (d?.moved) {
      rail.current.classList.remove('dragging');
      // a drag is not a click on the card underneath
      rail.current.addEventListener('click', (ev) => { ev.preventDefault(); ev.stopPropagation(); }, { capture: true, once: true });
    }
  };
  if (!s.active || !perfumes.length) return null;
  const move = (dir) => {
    const el = rail.current; if (!el) return;
    const step = el.clientWidth * 0.8 * dir * (ar ? -1 : 1);
    el.scrollBy({ left: step, behavior: 'smooth' });
  };
  return (
    <section className="hv-shelf" id="shop" aria-labelledby="hv-shelf-h">
      <div className="hv-wrap">
        <Reveal className="hv-head hv-head-row">
          <div>
            <p className="hv-kicker">{tx(s, 'kicker', ar)}</p>
            <h2 id="hv-shelf-h" className="hv-h2">{tx(s, 'title', ar)}</h2>
          </div>
          <div className="hv-arrows">
            <button type="button" onClick={() => move(-1)} disabled={edge.start} aria-label={T(ar, 'Previous', 'السابق')}><Icon n="arrow" size={18} /></button>
            <button type="button" onClick={() => move(1)} disabled={edge.end} aria-label={T(ar, 'Next', 'التالي')}><Icon n="arrow" size={18} /></button>
          </div>
        </Reveal>
      </div>
      <div
        className="hv-rail" role="list" ref={rail} onScroll={check}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={(e) => { paused.current = false; onUp(e); }}
        onPointerEnter={() => { paused.current = true; }} onTouchStart={() => { paused.current = true; }}
        onFocus={() => { paused.current = true; }} onBlur={() => { paused.current = false; }}
        onDragStart={(e) => e.preventDefault()}
      >
        {perfumes.map((p) => <Card key={p.id} p={p} />)}
      </div>
      <div className="hv-wrap hv-shelf-foot">
        <Link href="/shop/perfumes" className="hv-link">{tx(s, 'link', ar)} <Icon n="arrow" size={16} /></Link>
      </div>
    </section>
  );
}

function Band({ b, products, flip }) {
  const { lang, money } = useApp();
  const ar = lang === 'ar';
  const p = b.product_slug ? products.find((x) => x.slug === b.product_slug) : null;
  const img = b.img || p?.image;
  const tag = tx(b, 'badge', ar) || (p ? money(p.price) : '');
  const href = b.href || (p ? `/fragrance/${p.slug}` : '/shop');
  return (
    <section className={`hv-band${flip ? ' flip' : ''}`} aria-label={tx(b, 'kicker', ar) || tx(b, 'title', ar)}>
      <Reveal className="hv-band-media">
        {img && <Link href={href} tabIndex={-1} aria-hidden="true"><Image src={img} alt="" fill sizes="(max-width:900px) 100vw, 55vw" /></Link>}
      </Reveal>
      <Reveal className="hv-band-copy" delay={80}>
        {tx(b, 'kicker', ar) && <p className="hv-kicker">{tx(b, 'kicker', ar)}</p>}
        <h2 className="hv-band-h">{tx(b, 'title', ar)}</h2>
        {tx(b, 'text', ar) && <p className="hv-band-p">{tx(b, 'text', ar)}</p>}
        <div className="hv-band-cta">
          <Link href={href} className="hv-btn">{tx(b, 'cta', ar) || T(ar, 'Discover', 'اكتشف')}</Link>
          {tag && <span className="hv-band-tag">{tag}</span>}
        </div>
      </Reveal>
    </section>
  );
}

function Way({ s }) {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const items = (s.items || []).filter((it) => tx(it, 'title', ar));
  if (!s.active || !items.length) return null;
  return (
    <section className="hv-way" aria-labelledby="hv-way-h">
      <div className="hv-wrap">
        <Reveal className="hv-head">
          <p className="hv-kicker">{tx(s, 'kicker', ar)}</p>
          <h2 id="hv-way-h" className="hv-h2">{tx(s, 'title', ar)}</h2>
        </Reveal>
        <ul className="hv-tiles" data-n={items.length}>
          {items.map((it, i) => (
            <Reveal as="li" key={i} delay={i * 80} className="hv-tile">
              <span className="hv-tile-img">{it.img && <Image src={it.img} alt="" fill sizes="(max-width:900px) 50vw, 25vw" />}</span>
              <span className="hv-tile-t">
                <h3>{tx(it, 'title', ar)}</h3>
                {tx(it, 'text', ar) && <p>{tx(it, 'text', ar)}</p>}
              </span>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Quote({ reviews, s }) {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const list = (reviews?.reviews || []).filter((r) => r.body && r.body.length > 20).slice(0, 6);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (list.length < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 7000);
    return () => clearInterval(t);
  }, [list.length]);
  if (!s.active || !list.length) return null;
  const r = list[i];
  return (
    <section className="hv-quote" aria-label={T(ar, 'Customer reviews', 'آراء العملاء')}>
      <div className="hv-wrap hv-quote-in">
        <p className="hv-kicker">{tx(s, 'kicker', ar)}{reviews?.summary?.count ? ` · ★ ${reviews.summary.average.toFixed(1)}` : ''}</p>
        <blockquote key={r.id} className="hv-q">“{r.body}”</blockquote>
        <p className="hv-q-who">{r.name}{r.product_name ? <> · <Link href={`/fragrance/${r.product_slug}`}>{r.product_name}</Link></> : null}</p>
        {list.length > 1 && (
          <div className="hv-dots" role="tablist">
            {list.map((x, k) => <button key={x.id} type="button" role="tab" aria-selected={k === i} aria-label={`${k + 1}`} className={k === i ? 'on' : ''} onClick={() => setI(k)} />)}
          </div>
        )}
      </div>
    </section>
  );
}

function Journal({ entries, s }) {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const list = (entries || []).slice(0, 3);
  if (!s.active || !list.length) return null;
  const pick = (e, k) => (ar && e[`${k}_ar`]) || e[`${k}_en`] || '';
  return (
    <section className="hv-journal" aria-labelledby="hv-j-h">
      <div className="hv-wrap">
        <Reveal className="hv-head hv-head-row">
          <div>
            <p className="hv-kicker">{tx(s, 'kicker', ar)}</p>
            <h2 id="hv-j-h" className="hv-h2">{tx(s, 'title', ar)}</h2>
          </div>
          <Link href="/journal" className="hv-link">{tx(s, 'link', ar)} <Icon n="arrow" size={16} /></Link>
        </Reveal>
        <div className="hv-j-grid" data-n={list.length}>
          {list.map((e, i) => (
            <Reveal key={e.slug} delay={i * 90}>
              <Link href={`/journal/${e.slug}`} className="hv-j-card">
                <span className="hv-j-img">{e.cover_image && <Image src={e.cover_image} alt={pick(e, 'title')} fill sizes="(max-width:900px) 100vw, 33vw" />}</span>
                <span className="hv-fam">{pick(e, 'category')}</span>
                <h3>{pick(e, 'title')}</h3>
                <p>{pick(e, 'excerpt')}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function SignUp({ s }) {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  if (!s.active) return null;
  const submit = async (e) => {
    e.preventDefault();
    const v = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || v.length > 150) {
      return setStatus({ ok: false, msg: T(ar, 'Please enter a valid email address.', 'يرجى إدخال بريد إلكتروني صحيح.') });
    }
    setBusy(true);
    try {
      await subscribeNewsletter(v, ar ? 'ar' : 'en');
      setStatus({ ok: true, msg: T(ar, 'Thank you. You are on the list.', 'شكرًا لك. تمت إضافتك إلى القائمة.') });
      setEmail('');
    } catch {
      setStatus({ ok: false, msg: T(ar, 'That did not go through. Please try again.', 'لم يتم الاشتراك. يرجى المحاولة مرة أخرى.') });
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="hv-sign" aria-labelledby="hv-sign-h">
      <Reveal className="hv-wrap hv-sign-in">
        <p className="hv-kicker">ALAYNAA’S</p>
        <h2 id="hv-sign-h" className="hv-close-h">{tx(s, 'title', ar)}</h2>
        {tx(s, 'text', ar) && <p className="hv-sign-p">{tx(s, 'text', ar)}</p>}
        <form className="hv-sign-form" onSubmit={submit} noValidate>
          <label htmlFor="hv-sign-email" className="sr-only">{T(ar, 'Email address', 'البريد الإلكتروني')}</label>
          <input id="hv-sign-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={T(ar, 'Your email address', 'بريدك الإلكتروني')} dir="ltr" />
          <button type="submit" className="hv-btn light" disabled={busy}>{tx(s, 'cta', ar) || T(ar, 'Sign up', 'اشترك')}</button>
        </form>
        <p className={`hv-sign-note${status ? (status.ok ? ' ok' : ' err') : ''}`} role="status">
          {status ? status.msg : T(ar, 'Only news worth opening. Unsubscribe any time.', 'أخبار تستحق القراءة فقط. يمكنك إلغاء الاشتراك في أي وقت.')}
        </p>
      </Reveal>
    </section>
  );
}

export default function HomeV2({ products = [], reviews = null, journal = [] }) {
  useTone('light');
  const { lang, settings } = useApp();
  // Full bottles lead the carousel; perfumes sold only in 10ml for now follow (stable order otherwise)
  const perfumes = useMemo(() => {
    const list = products.filter((p) => p.category === 'perfumes');
    const full = (p) => { const v = vBig(p); return v && variantOpen(v) ? 0 : 1; };
    return list.map((p, i) => [p, i]).sort((a, b) => full(a[0]) - full(b[0]) || a[1] - b[1]).map(([p]) => p);
  }, [products]);
  const hs = useMemo(() => homeSections(settings?.home_sections), [settings?.home_sections]);
  const bands = hs.bands.filter((b) => b && b.active !== false && (b.title_en || b.title_ar));
  return (
    <div className="hv">
      <HeroSlider
        label={settings?.store_name || 'ALAYNAAS'}
        interval={Number(settings?.hero_interval) || 7}
        slides={buildHeroSlides(settings?.hero_slides, lang) || [{ img: '/images/opening.jpg', kick: 'ALAYNAAS', l1: 'For those who carry', l2: 'the crown.', cta: 'Shop the collection', href: '#shop' }]}
      />
      <TrustLine reviews={reviews} />
      <Collection perfumes={perfumes} s={hs.collection} />
      {bands.length > 0 && (
        <div className="hv-bands">
          {bands.map((b, i) => <Band key={b.key + i} b={b} products={products} flip={i % 2 === 1} />)}
        </div>
      )}
      <Way s={hs.way} />
      <Quote reviews={reviews} s={hs.reviews} />
      <Journal entries={journal} s={hs.journal} />
      <SignUp s={hs.signup} />
    </div>
  );
}
