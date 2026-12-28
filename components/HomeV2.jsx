'use client';

/**
 * HOMEPAGE (perfume-focused, 2026-12). A story in chapters with a dark / light rhythm:
 *   1 Opening (admin hero slides)      dark
 *   2 Trust line                        thin, light
 *   3 The collection: bottle shelf      warm beige
 *   4 Made in the UAE, for UAE life     dark
 *   5 Start small: 5 · 4 · 3            warm beige
 *   6 Signature spotlights (2)          light, alternating
 *   7 In their words: one quote         light
 *   8 From the journal                  beige
 *   9 Closing                           dark
 * Everything comes from live data (products, prices, reviews, journal, settings); no invented claims.
 * The previous homepage (HomeView in StoreViews.jsx) is kept for rollback.
 */
import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from '@/components/Link';
import { useApp, useTone } from './Providers';
import { Icon } from './Chrome';
import { Reveal } from './Reveal';
import HeroSlider from './HeroSlider';
import { buildHeroSlides } from '@/lib/hero';
import { variantOpen } from '@/lib/variants';

const T = (ar, en, arText) => (ar ? arText : en);
const fam = (p, ar) => {
  const f = p.fragrance_family;
  const s = typeof f === 'object' && f ? (ar ? f.ar || f.en : f.en) : String(f || '');
  return s.split(' · ').slice(0, 2).join(' · ');
};
const v10 = (p) => (p.variants || []).find((v) => /10\s*ml/i.test(v.key || v.label));
const vBig = (p) => (p.variants || []).find((v) => !/10\s*ml/i.test(v.key || v.label));
const name = (p, ar) => (ar && p.name_ar && /[؀-ۿ]/.test(p.name_ar) ? p.name_ar : p.name);
/** Preferred gallery photo by file-name hint, else the main photo */
const photo = (p, re) => (p.gallery || []).find((u) => re.test(decodeURIComponent(String(u)))) || p.image;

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

function Shelf({ perfumes }) {
  const { lang, money } = useApp();
  const ar = lang === 'ar';
  if (!perfumes.length) return null;
  return (
    <section className="hv-shelf" id="shop" aria-labelledby="hv-shelf-h">
      <div className="hv-wrap">
        <Reveal className="hv-head">
          <p className="hv-kicker">{T(ar, 'The collection', 'المجموعة')}</p>
          <h2 id="hv-shelf-h" className="hv-h2">{T(ar, `${perfumes.length} perfumes. Find the one that is yours.`, `${perfumes.length} عطور. اعثر على العطر الذي يشبهك.`)}</h2>
          <p className="hv-sub">{T(ar, 'Every perfume comes in 100ml, and in a 10ml size to try or to carry.', 'كل عطر متوفر بحجم 100 مل، وبحجم 10 مل للتجربة أو للحقيبة.')}</p>
        </Reveal>
      </div>
      <div className="hv-rail" role="list">
        {perfumes.map((p, i) => {
          const big = vBig(p); const small = v10(p);
          const notes = [...(p.notes?.top || []).slice(0, 2), ...(p.notes?.base || []).slice(0, 1)];
          return (
            <Reveal key={p.id} delay={Math.min(i, 5) * 60} className="hv-bottle" role="listitem">
              <Link href={`/fragrance/${p.slug}`} className="hv-bottle-in">
                <span className="hv-bottle-img">
                  {p.image && <Image src={p.image} alt={name(p, ar)} fill sizes="(max-width:700px) 60vw, 260px" />}
                </span>
                <span className="hv-bottle-t">
                  <span className="hv-fam">{fam(p, ar)}</span>
                  <strong>{name(p, ar)}</strong>
                  {notes.length > 0 && <span className="hv-notes">{notes.join(' · ')}</span>}
                  <span className="hv-price">
                    {big && variantOpen(big) ? `${big.label} ${money(big.price)}` : null}
                    {big && variantOpen(big) && small ? ' · ' : null}
                    {small ? `${small.label} ${money(small.price)}` : (!big ? money(p.price) : null)}
                  </span>
                </span>
              </Link>
            </Reveal>
          );
        })}
      </div>
      <div className="hv-wrap hv-shelf-foot">
        <Link href="/shop/perfumes" className="hv-link">{T(ar, 'See all perfumes', 'كل العطور')} <Icon n="arrow" size={16} /></Link>
      </div>
    </section>
  );
}

function Story() {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const beats = [
    { img: '/images/uae.jpg', h: T(ar, 'Made for the heat', 'مصنوع للحرارة'), p: T(ar, 'Built on rich bases of amber, oud, vanilla and musk, the part of a perfume that stays when the day gets hot.', 'مبني على قواعد غنية من العنبر والعود والفانيليا والمسك، الجزء الذي يبقى من العطر حين يشتد الحر.') },
    { img: '/images/story.jpg', h: T(ar, 'Made for the majlis', 'مصنوع للمجلس'), p: T(ar, 'Perfumes that sit beautifully over bakhoor and oud, the way scent has always been worn at home.', 'عطور تنسجم بجمال فوق البخور والعود، كما يُلبس العطر في بيوتنا منذ زمن.') },
    { img: '/images/workbench.jpg', h: T(ar, 'Made slowly', 'يُصنع بتأنٍّ'), p: T(ar, 'Formula 7 took seven versions. A perfume is only released when we would wear it every day ourselves.', 'احتاج Formula 7 إلى سبع نسخ. لا نطلق عطرًا إلا حين نرغب نحن في وضعه كل يوم.') },
  ];
  return (
    <section className="hv-story" aria-labelledby="hv-story-h">
      <div className="hv-wrap">
        <Reveal className="hv-head">
          <p className="hv-kicker">{T(ar, 'Made in the UAE', 'صُنع في الإمارات')}</p>
          <h2 id="hv-story-h" className="hv-h2">{T(ar, 'For life in the UAE.', 'لحياة الإمارات.')}</h2>
        </Reveal>
        <div className="hv-beats">
          {beats.map((b, i) => (
            <Reveal key={b.h} delay={i * 90} className="hv-beat">
              <span className="hv-beat-img"><Image src={b.img} alt="" fill sizes="(max-width:900px) 100vw, 33vw" /></span>
              <span className="hv-beat-n">0{i + 1}</span>
              <h3>{b.h}</h3>
              <p>{b.p}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function StartSmall({ products }) {
  const { lang, money } = useApp();
  const ar = lang === 'ar';
  const by = (slug) => products.find((p) => p.slug === slug);
  const ds = by('discovery-set'); const ts = by('travel-set');
  const ways = [
    { n: '5', h: T(ar, 'Free samples', 'عينات مجانية'), p: T(ar, 'Answer six quick questions and we pick five 2ml samples for you.', 'أجب عن ست أسئلة سريعة ونختار لك خمس عينات بحجم 2 مل.'), price: T(ar, 'Free', 'مجانًا'), href: '/atelier', cta: T(ar, 'Play the Scent Game', 'العب لعبة العطور') },
    ds && { n: '4', h: T(ar, 'The Discovery Set', 'مجموعة الاكتشاف'), p: T(ar, 'Choose four perfumes in 10ml, in a white or black box.', 'اختر أربعة عطور بحجم 10 مل، في علبة بيضاء أو سوداء.'), price: money(ds.price), href: '/fragrance/discovery-set', cta: T(ar, 'Build your set', 'كوّن مجموعتك') },
    ts && { n: '3', h: T(ar, 'The Travel Set', 'مجموعة السفر'), p: T(ar, 'Choose three perfumes in 10ml, for your bag and your travels.', 'اختر ثلاثة عطور بحجم 10 مل، لحقيبتك وأسفارك.'), price: money(ts.price), href: '/fragrance/travel-set', cta: T(ar, 'Build your travel set', 'كوّن مجموعة السفر') },
  ].filter(Boolean);
  return (
    <section className="hv-small" aria-labelledby="hv-small-h">
      <div className="hv-wrap">
        <Reveal className="hv-head">
          <p className="hv-kicker">{T(ar, 'Not sure yet?', 'لم تقرر بعد؟')}</p>
          <h2 id="hv-small-h" className="hv-h2">{T(ar, 'Start small. Choose well.', 'ابدأ صغيرًا. واختر جيدًا.')}</h2>
        </Reveal>
        <ol className="hv-ways">
          {ways.map((w, i) => (
            <Reveal as="li" key={w.n} delay={i * 90} className="hv-way">
              <Link href={w.href} className="hv-way-in">
                <span className="hv-num" aria-hidden="true">{w.n}</span>
                <span className="hv-way-t">
                  <span className="hv-way-price">{w.price}</span>
                  <h3>{w.h}</h3>
                  <p>{w.p}</p>
                  <span className="hv-link">{w.cta} <Icon n="arrow" size={16} /></span>
                </span>
              </Link>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Spotlight({ p, img, kicker, flip }) {
  const { lang, money, addItem } = useApp();
  const ar = lang === 'ar';
  if (!p) return null;
  const big = vBig(p); const small = v10(p);
  const levels = [['top', T(ar, 'Opens with', 'يبدأ بـ')], ['heart', T(ar, 'Heart', 'القلب')], ['base', T(ar, 'Stays with you', 'يبقى معك')]];
  const line = (ar && p.short_description_ar) || p.short_description || '';
  return (
    <section className={`hv-spot${flip ? ' flip' : ''}`}>
      <Reveal className="hv-spot-media">
        <Image src={img || p.image} alt={name(p, ar)} fill sizes="(max-width:900px) 100vw, 50vw" />
      </Reveal>
      <Reveal className="hv-spot-copy" delay={80}>
        <p className="hv-kicker">{kicker}</p>
        <h2 className="hv-spot-name">{name(p, ar)}</h2>
        {line && <p className="hv-spot-line">{line}</p>}
        <dl className="hv-spot-notes">
          {levels.filter(([k]) => (p.notes?.[k] || []).length).map(([k, label]) => (
            <div key={k}><dt>{label}</dt><dd>{p.notes[k].slice(0, 4).join(', ')}</dd></div>
          ))}
        </dl>
        <div className="hv-spot-buy">
          {big && variantOpen(big) && <button type="button" className="hv-btn" onClick={() => addItem(p, 1, big)}>{T(ar, `Add ${big.label}`, `أضف ${big.label}`)} · {money(big.price)}</button>}
          {small && variantOpen(small) && <button type="button" className={big && variantOpen(big) ? 'hv-btn ghost' : 'hv-btn'} onClick={() => addItem(p, 1, small)}>{T(ar, `Add ${small.label}`, `أضف ${small.label}`)} · {money(small.price)}</button>}
        </div>
        <Link href={`/fragrance/${p.slug}`} className="hv-link">{T(ar, 'Discover the perfume', 'اكتشف العطر')} <Icon n="arrow" size={16} /></Link>
      </Reveal>
    </section>
  );
}

function Quote({ reviews }) {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const list = (reviews?.reviews || []).filter((r) => r.body && r.body.length > 20).slice(0, 6);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (list.length < 2) return undefined;
    const t = setInterval(() => setI((x) => (x + 1) % list.length), 7000);
    return () => clearInterval(t);
  }, [list.length]);
  if (!list.length) return null;
  const r = list[i];
  return (
    <section className="hv-quote" aria-label={T(ar, 'Customer reviews', 'آراء العملاء')}>
      <div className="hv-wrap hv-quote-in">
        <p className="hv-kicker">{T(ar, 'In their words', 'بكلماتهم')}{reviews?.summary?.count ? ` · ★ ${reviews.summary.average.toFixed(1)}` : ''}</p>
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

function Journal({ entries }) {
  const { lang } = useApp();
  const ar = lang === 'ar';
  const list = (entries || []).slice(0, 2);
  if (!list.length) return null;
  const pick = (e, k) => (ar && e[`${k}_ar`]) || e[`${k}_en`] || '';
  return (
    <section className="hv-journal" aria-labelledby="hv-j-h">
      <div className="hv-wrap">
        <Reveal className="hv-head hv-head-row">
          <div>
            <p className="hv-kicker">{T(ar, 'From the journal', 'من اليوميات')}</p>
            <h2 id="hv-j-h" className="hv-h2">{T(ar, 'Wear it better.', 'ارتدِ عطرك بشكل أفضل.')}</h2>
          </div>
          <Link href="/journal" className="hv-link">{T(ar, 'All guides', 'كل الأدلة')} <Icon n="arrow" size={16} /></Link>
        </Reveal>
        <div className="hv-j-grid">
          {list.map((e, i) => (
            <Reveal key={e.slug} delay={i * 90}>
              <Link href={`/journal/${e.slug}`} className="hv-j-card">
                <span className="hv-j-img">{e.cover_image && <Image src={e.cover_image} alt={pick(e, 'title')} fill sizes="(max-width:900px) 100vw, 50vw" />}</span>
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

function Closing() {
  const { lang, settings } = useApp();
  const ar = lang === 'ar';
  const wa = String(settings?.whatsapp_number || '').replace(/\D/g, '');
  return (
    <section className="hv-close">
      <Reveal className="hv-wrap hv-close-in">
        <p className="hv-kicker">ALAYNAA’S</p>
        <h2 className="hv-close-h">{T(ar, 'For those who carry the crown.', 'لمن يحملون التاج.')}</h2>
        <div className="hv-close-cta">
          <Link href="/shop/perfumes" className="hv-btn light">{T(ar, 'Shop perfumes', 'تسوّق العطور')}</Link>
          {wa && <a href={`https://wa.me/${wa}`} className="hv-btn ghost light" target="_blank" rel="noopener noreferrer">{T(ar, 'Ask us on WhatsApp', 'اسألنا على واتساب')}</a>}
        </div>
      </Reveal>
    </section>
  );
}

export default function HomeV2({ products = [], reviews = null, journal = [] }) {
  useTone('light');
  const { lang, settings } = useApp();
  const ar = lang === 'ar';
  const perfumes = useMemo(() => products.filter((p) => p.category === 'perfumes'), [products]);
  const by = (slug) => products.find((p) => p.slug === slug);
  const f7 = by('formula7'); const smoke = by('oud-smoke');
  return (
    <div className="hv">
      <HeroSlider
        label={settings?.store_name || 'ALAYNAAS'}
        interval={Number(settings?.hero_interval) || 7}
        slides={buildHeroSlides(settings?.hero_slides, lang) || [{ img: '/images/opening.jpg', kick: 'ALAYNAAS', l1: 'For those who carry', l2: 'the crown.', cta: 'Shop the collection', href: '#shop' }]}
      />
      <TrustLine reviews={reviews} />
      <Shelf perfumes={perfumes} />
      <Story />
      <StartSmall products={products} />
      <div className="hv-spots">
        <Spotlight p={f7} img={f7 && photo(f7, /vibrant|slide1/i)} kicker={T(ar, 'The signature', 'العطر الأيقوني')} />
        <Spotlight p={smoke} img={smoke && photo(smoke, /with-bg|slide1/i)} kicker={T(ar, 'The bold one', 'الأكثر جرأة')} flip />
      </div>
      <Quote reviews={reviews} />
      <Journal entries={journal} />
      <Closing />
    </div>
  );
}
