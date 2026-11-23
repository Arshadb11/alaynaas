'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from '@/components/Link';
import { useApp } from './Providers';
import { composeAtelier, claimAtelier } from '@/lib/api';

/*
 * THE ATELIER: a short scent game for the website and for events.
 * Six quick questions; the API reads the answers and picks six samples, any mix that fits:
 * 2ml perfume vials, one piece of bakhoor or two pieces of oud ma'attar. The result shows samples,
 * never full products, and offers two ways on: the free samples (delivery only, through checkout)
 * or the full size / 10ml of the products behind them.
 * The question keys must match the API engine (server/src/services/atelier.engine.js).
 *
 * Event mode: open /atelier?event=1 once on the stand's tablet. The free samples option becomes
 * "collect at our stand" (name + WhatsApp), the result ends with "Next guest", and an idle
 * screen returns to the start by itself.
 */

const T = (en, ar) => ({ en, ar });
const EVENT_KEY = 'atelier:event';
const IDLE_MS = 90 * 1000;

const STEPS = [
  {
    key: 'who', type: 'one', q: T('Who are we finding scents for?', 'لمن نبحث عن العطور؟'),
    options: [
      ['self', T('For me', 'لي'), T('My own signature', 'بصمتي الخاصة')],
      ['him', T('For him', 'له'), T('A man I know', 'رجل أعرفه')],
      ['her', T('For her', 'لها'), T('A woman I know', 'امرأة أعرفها')],
      ['gift', T('A gift', 'هدية'), T('For someone special', 'لشخص مميز')],
    ],
  },
  {
    key: 'mood', type: 'many', max: 2, q: T('Pick the mood you want to wear', 'اختر المزاج الذي تريد أن ترتديه'), hint: T('Up to two', 'حتى خيارين'),
    options: [
      ['majestic', T('Majestic', 'ملكي'), T('Regal and unforgettable', 'مهيب ولا يُنسى'), ['#2a1f12', '#b08d57']],
      ['mysterious', T('Mysterious', 'غامض'), T('Deep, smoky, intriguing', 'عميق ومدخّن ومثير'), ['#14171a', '#4b4f58']],
      ['radiant', T('Radiant', 'مشرق'), T('Bright and joyful', 'مبهج ومضيء'), ['#f2c14e', '#f7e7b4']],
      ['serene', T('Serene', 'هادئ'), T('Soft, calm, clean', 'ناعم وهادئ ونقي'), ['#c9d3cf', '#eef1ee']],
      ['seductive', T('Seductive', 'جذّاب'), T('Warm and magnetic', 'دافئ وآسر'), ['#5b1a24', '#b4545f']],
      ['free', T('Free', 'حر'), T('Airy and fresh', 'منعش ومنطلق'), ['#7fb3c8', '#dcecf1']],
    ],
  },
  {
    key: 'place', type: 'one', q: T('Close your eyes. Where are you?', 'أغمض عينيك. أين أنت؟'),
    options: [
      ['desert', T('Desert at dusk', 'الصحراء عند الغروب'), T('Warm sand, cool wind', 'رمال دافئة ونسيم بارد'), ['#8a4b25', '#e2a65d']],
      ['taif', T('A rose garden', 'بستان ورد'), T('Petals at first light', 'بتلات مع أول ضوء'), ['#9b3b55', '#efb7c2']],
      ['sea', T('The open sea', 'البحر المفتوح'), T('Salt air, white shore', 'هواء مالح وشاطئ أبيض'), ['#1f5a7a', '#a7d3e3']],
      ['souk', T('The old souk', 'السوق القديم'), T('Saffron, spice, incense', 'زعفران وبهارات وبخور'), ['#7a2e14', '#d98b3a']],
      ['lounge', T('A velvet night', 'ليلة مخملية'), T('Leather, embers, late hours', 'جلد وجمر وسهر'), ['#1d1416', '#6b3a3f']],
      ['orchard', T('A blooming orchard', 'بستان مزهر'), T('Citrus and white flowers', 'حمضيات وزهور بيضاء'), ['#d9a21b', '#f6eab0']],
      ['forest', T('Forest after rain', 'غابة بعد المطر'), T('Cedar, moss, green leaves', 'أرز وطحلب وأوراق'), ['#23402f', '#8db08e']],
    ],
  },
  {
    key: 'occasion', type: 'one', q: T('When will you wear it most?', 'متى سترتديه غالبًا؟'),
    options: [
      ['daily', T('Every day', 'كل يوم'), T('Work and everywhere', 'العمل وكل مكان')],
      ['evening', T('Evenings', 'الأمسيات'), T('Dinners and nights out', 'العشاء والسهرات')],
      ['special', T('Special occasions', 'المناسبات الخاصة'), T('Weddings and Eid', 'الأعراس والأعياد')],
      ['majlis', T('Majlis & gatherings', 'المجالس'), T('To be noticed', 'ليلفت الأنظار')],
      ['summer', T('Hot summer days', 'أيام الصيف الحارة'), T('Light and fresh', 'خفيف ومنعش')],
    ],
  },
  {
    key: 'loves', type: 'many', max: 3, chips: true, q: T('Tap the scents you already love', 'اختر الروائح التي تحبها'), hint: T('Up to three', 'حتى ثلاثة'),
    options: [
      ['oud', T('Oud', 'العود')], ['rose', T('Rose', 'الورد')], ['amber', T('Amber', 'العنبر')], ['musk', T('Musk', 'المسك')],
      ['citrus', T('Citrus', 'الحمضيات')], ['spices', T('Spices', 'البهارات')], ['woods', T('Woods', 'الأخشاب')],
      ['white', T('White flowers', 'الزهور البيضاء')], ['incense', T('Incense & bakhoor', 'البخور')], ['fruity', T('Fruits', 'الفواكه')],
      ['fresh', T('Fresh & marine', 'المنعش والبحري')], ['leather', T('Leather', 'الجلد')], ['sweet', T('Vanilla & sweet', 'الفانيليا والحلو')],
    ],
  },
  {
    key: 'avoid', type: 'many', max: 3, chips: true, optional: true, q: T('Anything you would rather skip?', 'هل هناك ما تفضّل تجنّبه؟'), hint: T('Optional', 'اختياري'),
    options: [
      ['sweet', T('Too sweet', 'الحلو جدًا')], ['smoky', T('Smoky', 'المدخّن')], ['floral', T('Too floral', 'الزهري جدًا')],
      ['strong', T('Too strong', 'القوي جدًا')], ['powdery', T('Powdery', 'البودري')], ['fruity', T('Fruity', 'الفاكهي')],
    ],
  },
];
const EMPTY = { who: '', mood: [], place: '', occasion: '', loves: [], avoid: [] };

const TONES = {
  woody: ['#4a2f1b', '#9a6a3c'], floral: ['#8f3f55', '#e3a0b1'], amber: ['#7a3f10', '#e0a04a'], fresh: ['#3f7b78', '#bfe0d9'],
  spicy: ['#6e2a12', '#c9733a'], musky: ['#8c7e70', '#e6dccf'], smoky: ['#2b2624', '#7b6f66'], sweet: ['#8a3f2a', '#e7a37a'],
};

const readEvent = () => { try { return sessionStorage.getItem(EVENT_KEY) === '1'; } catch { return false; } };

/** Event mode: on while the tablet's session lasts (?event=1 turns it on, ?event=0 off). */
function useEventMode() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('event');
      if (p === '1') sessionStorage.setItem(EVENT_KEY, '1');
      if (p === '0') sessionStorage.removeItem(EVENT_KEY);
    } catch { /* ignore */ }
    setOn(readEvent());
  }, []);
  return on;
}

/** Calls onIdle after `ms` without a touch, click, key or scroll. */
function useIdle(active, ms, onIdle) {
  const cb = useRef(onIdle);
  cb.current = onIdle;
  useEffect(() => {
    if (!active) return undefined;
    let t;
    const reset = () => { clearTimeout(t); t = setTimeout(() => cb.current(), ms); };
    const evs = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => { clearTimeout(t); evs.forEach((e) => window.removeEventListener(e, reset)); };
  }, [active, ms]);
}

/* ───────────── The game ───────────── */
export function AtelierComposer() {
  const { lang, settings = {} } = useApp();
  const isAr = lang === 'ar';
  const pick = (t) => (t ? (isAr ? t.ar : t.en) : '');
  const router = useRouter();
  const event = useEventMode();

  const [step, setStep] = useState(-1); // -1 = intro
  const [a, setA] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState(0);
  const [error, setError] = useState('');

  const restart = useCallback(() => { setStep(-1); setA(EMPTY); setError(''); }, []);
  useIdle(event && step >= 0 && !busy, IDLE_MS, restart);

  const s = STEPS[step];
  const L = isAr
    ? { kicker: 'الأتيليه', title: 'لعبة العطور', lead: 'ست أسئلة سريعة، ونقرأ إجاباتك لنختار لك ست عينات تشبهك: قوارير عطر بحجم 2 مل، أو بخور، أو معطّر عود. العينات مجانية، وتدفع رسوم التوصيل فقط. لا إجابات خاطئة، فقط اختر ما يشبهك.', start: 'لنبدأ', meta: ['دقيقة واحدة', '٦ أسئلة', '٦ عينات مجانية'], back: 'رجوع', next: 'التالي', reveal: 'اكشف عيناتي', skip: 'تخطَّ', of: 'من', phases: ['نقرأ إجاباتك…', 'نتجوّل بين المجموعة…', 'نختار عيناتك الست…', 'نجهّز القوارير…'], err: 'تعذّر تجهيز مجموعتك، حاول مرة أخرى.', sample: 'عينة', mystery: '؟' }
    : { kicker: 'The Atelier', title: 'The Scent Game', lead: 'Six quick questions. We read your answers and pick six samples that suit you: 2ml perfume vials, bakhoor or oud ma’attar. The samples are free, you only pay delivery. No wrong answers, just choose what feels like you.', start: 'Let’s play', meta: ['1 minute', '6 questions', '6 free samples'], back: 'Back', next: 'Next', reveal: 'Reveal my samples', skip: 'Skip', of: 'of', phases: ['Reading your answers…', 'Walking through the collection…', 'Picking your six samples…', 'Filling the vials…'], err: 'Could not prepare your set. Please try again.', sample: 'Sample', mystery: '?' };

  const enabled = settings.atelier_enabled !== false;

  const valid = useMemo(() => {
    if (!s) return true;
    if (s.type === 'one') return Boolean(a[s.key]);
    if (s.type === 'many') return s.optional || a[s.key].length > 0;
    return true;
  }, [s, a]);

  const choose = (key, val, type, max) => {
    setA((p) => {
      if (type === 'one') return { ...p, [key]: val };
      const cur = p[key];
      if (cur.includes(val)) return { ...p, [key]: cur.filter((x) => x !== val) };
      if (cur.length >= max) return { ...p, [key]: [...cur.slice(1), val] };
      return { ...p, [key]: [...cur, val] };
    });
    if (type === 'one') setTimeout(() => setStep((x) => Math.min(x + 1, STEPS.length - 1)), 260);
  };

  async function reveal() {
    setBusy(true); setError(''); setPhase(0);
    const tick = setInterval(() => setPhase((p) => Math.min(p + 1, 3)), 800);
    try {
      const [res] = await Promise.all([
        composeAtelier({ answers: a, lang }),
        new Promise((r) => setTimeout(r, 3200)), // a little suspense
      ]);
      try { sessionStorage.setItem(`atelier:${res.code}`, '1'); } catch { /* ignore */ }
      router.push(`${isAr ? '/ar' : ''}/atelier/${res.code}`);
    } catch (e) {
      setError(e?.message || L.err);
      setBusy(false);
    } finally {
      clearInterval(tick);
    }
  }

  if (!enabled) {
    return <div className="atl atl-off"><p>{isAr ? 'الأتيليه غير متاح حاليًا.' : 'The Atelier is closed for now.'}</p><Link href="/shop" className="btn">{isAr ? 'تسوّق المجموعة' : 'Shop the collection'}</Link></div>;
  }

  if (busy) {
    return (
      <div className="atl atl-busy" aria-live="polite">
        <div className="atl-shuffle" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} style={{ '--i': i }} />)}</div>
        <p className="atl-kicker">{L.kicker}</p>
        <p className="atl-phase">{L.phases[phase]}</p>
      </div>
    );
  }

  if (step < 0) {
    return (
      <div className={`atl atl-intro${event ? ' is-event' : ''}`}>
        <div className="atl-intro-copy">
          <p className="atl-kicker">{L.kicker}</p>
          <h1>{L.title}</h1>
          <p className="atl-lead">{L.lead}</p>
          <ul className="atl-meta">{L.meta.map((m) => <li key={m}>{m}</li>)}</ul>
          <button type="button" className="btn btn-fill atl-start" onClick={() => setStep(0)}>{L.start}</button>
        </div>
        <div className="atl-intro-art" aria-hidden="true">
          <div className="atl-fan">
            {[1, 2, 3, 4, 5, 6].map((n) => <span key={n} className="atl-fan-card" style={{ '--n': n }}><em>{L.sample}</em><b>{L.mystery}</b></span>)}
          </div>
        </div>
      </div>
    );
  }

  const last = step === STEPS.length - 1;
  return (
    <div className={`atl atl-q${event ? ' is-event' : ''}`}>
      <div className="atl-progress" aria-hidden="true"><i style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      <p className="atl-count">{step + 1} {L.of} {STEPS.length}</p>
      <h2 className="atl-question">{pick(s.q)}</h2>
      {s.hint && <p className="atl-hint">{pick(s.hint)}</p>}

      {(s.type === 'one' || s.type === 'many') && !s.chips && (
        <div className={`atl-cards ${s.options[0][3] ? 'atl-cards-tone' : ''}`}>
          {s.options.map(([val, label, sub, tone]) => {
            const on = s.type === 'one' ? a[s.key] === val : a[s.key].includes(val);
            return (
              <button key={val} type="button" className={`atl-card ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => choose(s.key, val, s.type, s.max)}
                style={tone ? { '--c1': tone[0], '--c2': tone[1] } : undefined}>
                {tone && <span className="atl-swatch" aria-hidden="true" />}
                <strong>{pick(label)}</strong>
                {sub && <span>{pick(sub)}</span>}
              </button>
            );
          })}
        </div>
      )}

      {s.chips && (
        <div className="atl-chips">
          {s.options.map(([val, label]) => {
            const on = a[s.key].includes(val);
            return <button key={val} type="button" className={`atl-chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => choose(s.key, val, 'many', s.max)}>{pick(label)}</button>;
          })}
        </div>
      )}

      {error && <p className="ct-err">{error}</p>}
      <div className="atl-nav">
        <button type="button" className="atl-back" onClick={() => setStep((x) => x - 1)}>{L.back}</button>
        {last
          ? <button type="button" className="btn btn-fill" disabled={!valid} onClick={reveal}>{L.reveal}</button>
          : (s.type !== 'one') && <button type="button" className="btn btn-fill" disabled={!valid} onClick={() => setStep((x) => x + 1)}>{s.optional && !a[s.key].length ? L.skip : L.next}</button>}
      </div>
    </div>
  );
}

/* A 1080×1920 image of the set for Instagram / Snapchat stories (drawn in the browser, nothing uploaded) */
async function storyImage({ name, code, lines, isAr }) {
  const W = 1080; const H = 1920;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  const font = getComputedStyle(document.body).fontFamily;
  try { await document.fonts?.ready; } catch { /* ignore */ }
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d3025'); g.addColorStop(1, '#0d1611');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#b8935a'; x.lineWidth = 3; x.strokeRect(70, 70, W - 140, H - 140);
  x.lineWidth = 1; x.strokeRect(92, 92, W - 184, H - 184);
  x.textAlign = 'center'; x.direction = isAr ? 'rtl' : 'ltr';
  const text = (t, y, size, color, weight = 400, spacing = 0) => {
    x.font = `${weight} ${size}px ${font}`; x.fillStyle = color;
    if ('letterSpacing' in x) x.letterSpacing = `${spacing}px`;
    x.fillText(t, W / 2, y);
  };
  const wrap = (t, size, weight, max) => {
    x.font = `${weight} ${size}px ${font}`;
    const words = String(t).split(' '); const out = []; let line = '';
    words.forEach((w) => { const test = line ? `${line} ${w}` : w; if (x.measureText(test).width > max && line) { out.push(line); line = w; } else line = test; });
    if (line) out.push(line);
    return out;
  };
  text("ALAYNAA'S", 250, 34, '#b8935a', 500, 12);
  text(isAr ? 'عطوري من الأتيليه' : 'MY ATELIER SCENTS', 330, 34, '#b8935a', 400, isAr ? 0 : 8);
  let y = 500;
  wrap(name, 96, 300, 840).forEach((l) => { text(l, y, 96, '#f4efe5', 300); y += 112; });
  y = Math.max(y + 90, 820);
  lines.forEach((ln) => {
    x.strokeStyle = 'rgba(184,147,90,.45)'; x.lineWidth = 1;
    x.beginPath(); x.moveTo(220, y - 62); x.lineTo(W - 220, y - 62); x.stroke();
    text(ln.k, y, 28, '#b8935a', 500, isAr ? 0 : 6);
    text(ln.v, y + 62, 52, '#f4efe5', 400);
    y += 168;
  });
  text(`N° ${code}`, 1680, 32, '#b8935a', 500, 6);
  text('alaynaas.com/atelier', 1745, 34, '#cfc6b4', 400, 2);
  return new Promise((r) => c.toBlob(r, 'image/png'));
}

/* ───────────── One sample: face down, then turned over (a sample, never a full product) ───────────── */
const VIAL_IMG = '/images/atelier/vial-2ml.jpg';

function SampleCard({ item, index, open, onOpen, isAr, labels }) {
  const p = item.product;
  const name = isAr ? p.name_ar || p.name : p.name;
  const pk = (o) => (o ? (isAr ? o.ar : o.en) : '');
  const vial = (item.kind || 'vial') === 'vial';
  const img = vial ? VIAL_IMG : p.image || VIAL_IMG;
  const no = String(index + 1).padStart(2, '0');
  return (
    <li className={`atl-flip${open ? ' is-open' : ''} is-${item.kind || 'vial'}`} style={{ '--d': index }}>
      <button type="button" className="atl-flip-in" onClick={onOpen} aria-expanded={open} aria-label={open ? `${name}, ${pk(item.format)}` : `${labels.sample} ${no}: ${labels.tap}`} disabled={open}>
        <span className="atl-flip-back" aria-hidden="true">
          <em>{labels.sample} {no}</em>
          <svg viewBox="0 0 40 24"><path d="M3 21 L6 6 L14 13 L20 2 L26 13 L34 6 L37 21 Z" /></svg>
          <b>{labels.tap}</b>
        </span>
        <span className="atl-flip-front">
          <span className={`atl-flip-img${vial ? ' is-vial' : ''}`}>
            <img src={img} alt="" loading="lazy" />
            {vial && <span className="atl-vial-label" aria-hidden="true">{name}</span>}
            {item.match ? <i dir="ltr">{item.match}%</i> : null}
          </span>
          <span className="atl-flip-k">{pk(item.format)}</span>
          <strong>{name}</strong>
          <span className="atl-flip-why">{pk(item.why)}</span>
        </span>
      </button>
    </li>
  );
}

/* Full size or 10ml of the products behind the samples: sizes only, as a compact list */
function FullSizes({ samples, isAr, money, addItem }) {
  const pname = (p) => (isAr ? p.name_ar || p.name : p.name);
  const seen = new Set();
  const products = samples.map((s) => s.product).filter((p) => p && !seen.has(p.id) && seen.add(p.id));
  return (
    <ul className="atl-sizes">
      {products.map((p) => {
        const sizes = (p.variants || []).length ? p.variants : (p.price ? [{ key: p.size || 'std', label: p.size || '', price: p.price }] : []);
        return (
          <li key={p.id}>
            <Link href={`/fragrance/${p.slug}`} className="atl-sizes-name">{pname(p)}</Link>
            <span className="atl-sizes-opts">
              {sizes.length ? sizes.map((v) => {
                const sold = v.in_stock === false;
                return (
                  <button key={v.key} type="button" className="atl-size" disabled={sold}
                    onClick={() => addItem({ ...p, name: pname(p) }, 1, (p.variants || []).length ? v : undefined)}>
                    {v.label ? <b dir="ltr">{v.label}</b> : null}
                    <span>{sold ? (isAr ? 'نفدت الكمية' : 'Sold out') : money(v.price)}</span>
                  </button>
                );
              }) : <Link href={`/fragrance/${p.slug}`} className="tlink">{isAr ? 'التفاصيل' : 'Details'}</Link>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/* ───────────── Result: six samples, then free samples (pay delivery) or full sizes ───────────── */
export function AtelierResult({ creation }) {
  const { lang, settings = {}, money, addItem, addSamples, items } = useApp();
  const isAr = lang === 'ar';
  const router = useRouter();
  const event = useEventMode();
  const f = creation.formula;
  const pk = (o) => (o ? (isAr ? o.ar : o.en) : '');
  const samples = creation.samples || [];
  const offer = isAr ? settings.atelier_gift_ar : settings.atelier_gift_en;
  const delivery = Number(settings.shipping_fee);
  const [deep, light] = TONES[f.tone] || TONES.amber;

  const [mine, setMine] = useState(false);
  const [opened, setOpened] = useState(() => new Set());
  const [showSizes, setShowSizes] = useState(false);
  const [claimed, setClaimed] = useState(Boolean(creation.reserved) && !creation.samples_ordered);
  const [form, setForm] = useState({ name: '', phone: '', website: '' });
  const [sending, setSending] = useState(false);
  const [claimErr, setClaimErr] = useState('');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const claimRef = useRef(null);

  useEffect(() => {
    let own = false;
    try { own = Boolean(sessionStorage.getItem(`atelier:${creation.code}`)); } catch { /* ignore */ }
    setMine(own);
    // The guest who just played sees the cards turn one by one; a shared link opens with them face up
    if (!own) { setOpened(new Set(samples.map((_, i) => i))); return undefined; }
    const timers = samples.map((_, i) => setTimeout(() => setOpened((o) => new Set(o).add(i)), 900 + i * 550));
    return () => timers.forEach(clearTimeout);
  }, [creation.code]); // eslint-disable-line react-hooks/exhaustive-deps

  const allOpen = opened.size >= samples.length;
  const nextGuest = useCallback(() => {
    try { sessionStorage.removeItem(`atelier:${creation.code}`); } catch { /* ignore */ }
    router.push(`${isAr ? '/ar' : ''}/atelier`);
  }, [creation.code, isAr, router]);
  useIdle(event && allOpen, IDLE_MS, nextGuest);

  const L = isAr
    ? { kicker: 'عيناتك من الأتيليه', yours: 'عيناتك الست', sample: 'عينة', tap: 'اضغط لتكشف', character: 'الطابع', choose: 'كيف تريد عطورك؟', freeK: 'عينات مجانية', freeH: 'جرّبها في البيت', freeP: 'العينات الست مجانية بالكامل، وتدفع رسوم التوصيل فقط.', delivery: 'التوصيل', freeBtn: 'احصل على عيناتي المجانية', inBag: 'عيناتك في السلة: أكمل الطلب', ordered: 'تم طلب عينات هذه النتيجة. العب مرة أخرى لمجموعة جديدة.', fullK: 'الحجم الكامل أو 10 مل', fullH: 'وقعت في حب أحدها؟', fullP: 'اطلب العطر الذي أحببته بحجمه الكامل أو بحجم 10 مل.', fullBtn: 'اختر الأحجام', hide: 'إخفاء الأحجام', standK: 'في جناحنا', standH: 'استلم عيناتك الآن', standP: 'اترك اسمك ورقم واتساب، وسيسلّمك فريقنا العينات الست فورًا.', name: 'الاسم', phone: 'رقم واتساب', claim: 'استلم عيناتي', sending: 'جارٍ الإرسال…', claimErr: 'تعذّر الإرسال، تحقق من الاسم والرقم وحاول مرة أخرى.', doneH: 'تم! عيناتك محجوزة', doneP: 'أرِ هذه الشاشة لفريقنا وسيسلّمك عيناتك الآن.', code: 'رمزك', next: 'الضيف التالي', share: 'شارك الرابط', copied: 'تم نسخ الرابط', story: 'احفظ صورة للقصص', saving: 'جارٍ التحضير…', again: 'العب مرة أخرى', own: 'العب لعبة العطور', empty: 'نجهّز مجموعتك قريبًا. اكتشف مجموعتنا في الأثناء.', shop: 'تسوّق المجموعة', setName: 'عينات الأتيليه', setSize: '٦ عينات مجانية' }
    : { kicker: 'Your Atelier samples', yours: 'Your six samples', sample: 'Sample', tap: 'Tap to reveal', character: 'Character', choose: 'How would you like them?', freeK: 'Free samples', freeH: 'Try them at home', freeP: 'All six samples are completely free. You only pay for delivery.', delivery: 'Delivery', freeBtn: 'Get my free samples', inBag: 'Your samples are in your bag: check out', ordered: 'The samples of this result were already ordered. Play again for a new set.', fullK: 'Full size or 10ml', fullH: 'Already in love with one?', fullP: 'Order the perfume you loved in its full size or a 10ml travel size.', fullBtn: 'Choose sizes', hide: 'Hide sizes', standK: 'At our stand', standH: 'Collect your samples now', standP: 'Leave your name and WhatsApp and our team hands you all six samples right away.', name: 'Name', phone: 'WhatsApp number', claim: 'Collect my samples', sending: 'Sending…', claimErr: 'Could not send. Check your name and number and try again.', doneH: 'Done! Your samples are reserved', doneP: 'Show this screen to our team and they will hand you your samples now.', code: 'Your code', next: 'Next guest', share: 'Share link', copied: 'Link copied', story: 'Save image for Stories', saving: 'Preparing…', again: 'Play again', own: 'Play the scent game', empty: 'Your set is being prepared. Meanwhile, discover the collection.', shop: 'Shop the collection', setName: 'Atelier samples', setSize: '6 free samples' };

  const pname = (p) => (isAr ? p.name_ar || p.name : p.name);
  const kitInBag = items.some((i) => i.samples === creation.code);

  function getFreeSamples() {
    if (!kitInBag) addSamples({ code: creation.code, name: `${L.setName} · ${pk(f.name)}`, size: L.setSize });
    router.push(`${isAr ? '/ar' : ''}/checkout`);
  }

  async function claim(e) {
    e.preventDefault();
    setSending(true); setClaimErr('');
    try {
      await claimAtelier(creation.code, { name: form.name.trim(), phone: form.phone.trim(), website: form.website });
      setClaimed(true);
      setTimeout(() => claimRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
    } catch (err) {
      setClaimErr(err?.message && !/HTTP|fetch/i.test(err.message) ? err.message : L.claimErr);
    } finally {
      setSending(false);
    }
  }

  async function share() {
    const url = window.location.href;
    const title = pk(f.name);
    try {
      if (navigator.share) { await navigator.share({ title, text: isAr ? `هذه عيناتي من لعبة الأتيليه في عاليناء: «${title}»` : `My samples from the ALAYNAA'S Atelier game: "${title}"`, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch { /* cancelled */ }
  }

  async function saveStory() {
    setSaving(true);
    try {
      const lines = samples.map((s) => ({ k: pk(s.format), v: pname(s.product) }));
      const blob = await storyImage({ name: pk(f.name), code: creation.code, lines, isAr });
      const file = new File([blob], `atelier-${creation.code}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: pk(f.name) }); return; }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = file.name; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    } catch { /* cancelled */ } finally { setSaving(false); }
  }

  const standOption = claimed ? (
    <div className="atl-claimed">
      <svg className="atl-claimed-mark" viewBox="0 0 40 24" aria-hidden="true"><path d="M3 21 L6 6 L14 13 L20 2 L26 13 L34 6 L37 21 Z" /></svg>
      <h2>{L.doneH}</h2>
      <p>{L.doneP}</p>
      <p className="atl-claimed-code"><span>{L.code}</span><b dir="ltr">{creation.code}</b></p>
      <ol className="atl-claimed-list">
        {samples.map((s, i) => <li key={`${s.product.id}-${i}`}><span>{pk(s.format)}</span><b>{pname(s.product)}</b></li>)}
      </ol>
      <button type="button" className="btn btn-fill atl-next" onClick={nextGuest}>{L.next}</button>
    </div>
  ) : (
    <form className="atl-claim-form" onSubmit={claim}>
      <p className="atl-opt-k">{L.standK}</p>
      <h2>{L.standH}</h2>
      <p className="atl-claim-sub">{L.standP}</p>
      <div className="atl-claim-row">
        <label><span>{L.name}</span><input className="inp" required minLength={2} maxLength={100} autoComplete="name" value={form.name} onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))} /></label>
        <label><span>{L.phone}</span><input className="inp" required type="tel" inputMode="tel" dir="ltr" pattern="[+0-9 ()\-]{7,20}" placeholder="+971 50 000 0000" autoComplete="tel" value={form.phone} onChange={(e) => setForm((v) => ({ ...v, phone: e.target.value }))} /></label>
        <input className="atl-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => setForm((v) => ({ ...v, website: e.target.value }))} />
      </div>
      {claimErr && <p className="ct-err">{claimErr}</p>}
      <button type="submit" className="btn btn-fill btn-block" disabled={sending}>{sending ? L.sending : L.claim}</button>
    </form>
  );

  return (
    <div className={`atl atl-res atl-game${event ? ' is-event' : ''}`} style={{ '--t1': deep, '--t2': light }}>
      <section className="atl-set-head">
        <p className="atl-kicker">{L.kicker} · <span dir="ltr">{creation.code}</span></p>
        <h1>{pk(f.name)}</h1>
        <p className="atl-alt" dir={isAr ? 'ltr' : 'rtl'}>{isAr ? f.name.en : f.name.ar}</p>
        <p className="atl-story">{pk(creation.story)}</p>
        {f.accords?.length > 0 && <p className="atl-char"><span>{L.character}</span>{f.accords.slice(0, 3).map((x) => pk(x)).join(' · ')}</p>}
      </section>

      {samples.length === 0 ? (
        <section className="atl-done"><p>{L.empty}</p><Link href="/shop" className="btn btn-fill">{L.shop}</Link></section>
      ) : (
        <>
          <section className="atl-set" aria-label={L.yours}>
            <ol className="atl-set-grid">
              {samples.map((s, i) => (
                <SampleCard key={`${s.product.id}-${i}`} item={s} index={i} open={opened.has(i)}
                  onOpen={() => setOpened((o) => new Set(o).add(i))} isAr={isAr} labels={L} />
              ))}
            </ol>
          </section>

          <section className={`atl-choose${allOpen ? ' is-ready' : ''}`} ref={claimRef} aria-live="polite">
            <h2 className="atl-choose-h">{L.choose}</h2>
            <div className="atl-opts">
              <div className="atl-opt is-free">
                {event ? standOption : (
                  <>
                    <p className="atl-opt-k">{L.freeK}</p>
                    <h3>{L.freeH}</h3>
                    <p>{offer || L.freeP}</p>
                    <p className="atl-opt-price">
                      <span><b dir="ltr">6 ×</b> {isAr ? 'مجانًا' : 'free'}</span>
                      {delivery > 0 && <span>{L.delivery} <b>{money(delivery)}</b></span>}
                    </p>
                    {creation.samples_ordered
                      ? <p className="atl-opt-note">{L.ordered}</p>
                      : <button type="button" className="btn btn-fill btn-block" onClick={getFreeSamples}>{kitInBag ? L.inBag : L.freeBtn}</button>}
                  </>
                )}
              </div>
              <div className="atl-opt is-full">
                <p className="atl-opt-k">{L.fullK}</p>
                <h3>{L.fullH}</h3>
                <p>{L.fullP}</p>
                <button type="button" className="btn btn-block" aria-expanded={showSizes} onClick={() => setShowSizes((v) => !v)}>{showSizes ? L.hide : L.fullBtn}</button>
                {showSizes && <FullSizes samples={samples} isAr={isAr} money={money} addItem={addItem} />}
              </div>
            </div>
          </section>
        </>
      )}

      <div className="atl-actions atl-set-actions">
        {event ? (
          <button type="button" className="tlink" onClick={nextGuest}>{L.next}</button>
        ) : (
          <>
            <button type="button" className="tlink" onClick={saveStory} disabled={saving}>{saving ? L.saving : L.story}</button>
            <button type="button" className="tlink" onClick={share}>{copied ? L.copied : L.share}</button>
            <Link href="/atelier" className="tlink">{mine ? L.again : L.own}</Link>
          </>
        )}
      </div>
    </div>
  );
}
