'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from '@/components/Link';
import { useApp } from './Providers';
import { composeAtelier, claimAtelier } from '@/lib/api';

/*
 * THE ATELIER: a short scent game for the website and for events.
 * Six quick questions; the API reads the answers and picks four perfume samples and one
 * bakhoor tab or oud ma'attar from the shop. The guest claims the set with name + WhatsApp.
 * The question keys must match the API engine (server/src/services/atelier.engine.js).
 *
 * Event mode: open /atelier?event=1 once on the stand's tablet. The result then ends with
 * "Next guest", and an idle screen returns to the start by itself.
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
    ? { kicker: 'الأتيليه', title: 'لعبة العطور', lead: 'ست أسئلة سريعة، ونقرأ إجاباتك لنختار لك أربعة عطور تجرّبها، ومعها بخور أو معطّر عود يكمل حضورك. لا إجابات خاطئة، فقط اختر ما يشبهك.', start: 'لنبدأ', meta: ['دقيقة واحدة', '٦ أسئلة', '٤ عينات ولمسة أخيرة'], back: 'رجوع', next: 'التالي', reveal: 'اكشف عطوري', skip: 'تخطَّ', of: 'من', phases: ['نقرأ إجاباتك…', 'نتجوّل بين المجموعة…', 'نختار عطورك الأربعة…', 'نختار لمستك الأخيرة…'], err: 'تعذّر تجهيز مجموعتك، حاول مرة أخرى.', sample: 'عينة', finish: 'اللمسة الأخيرة', mystery: '؟' }
    : { kicker: 'The Atelier', title: 'The Scent Game', lead: 'Six quick questions. We read your answers and pick four perfumes for you to try, plus a bakhoor or oud ma’attar to finish the look. No wrong answers, just choose what feels like you.', start: 'Let’s play', meta: ['1 minute', '6 questions', '4 samples + a finishing touch'], back: 'Back', next: 'Next', reveal: 'Reveal my scents', skip: 'Skip', of: 'of', phases: ['Reading your answers…', 'Walking through the collection…', 'Picking your four perfumes…', 'Choosing your finishing touch…'], err: 'Could not prepare your set. Please try again.', sample: 'Sample', finish: 'The finish', mystery: '?' };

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
        <div className="atl-shuffle" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ '--i': i }} />)}</div>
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
            {[1, 2, 3, 4].map((n) => <span key={n} className="atl-fan-card" style={{ '--n': n }}><em>{L.sample}</em><b>{L.mystery}</b></span>)}
            <span className="atl-fan-card is-finish" style={{ '--n': 5 }}><em>{L.finish}</em><b>{L.mystery}</b></span>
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

/* ───────────── One card of the set: face down, then turned over ───────────── */
function SetCard({ item, index, kind, open, onOpen, isAr, money, onAdd, labels }) {
  const p = item.product;
  const name = isAr ? p.name_ar || p.name : p.name;
  const pk = (o) => (o ? (isAr ? o.ar : o.en) : '');
  const finish = kind === 'finish';
  const ten = (p.variants || []).find((v) => v.key === '10ml' && v.in_stock !== false);
  const buyVariant = finish ? (p.variants || [])[0] : ten;
  const price = buyVariant ? buyVariant.price : p.price;
  return (
    <li className={`atl-flip${open ? ' is-open' : ''}${finish ? ' is-finish' : ''}`} style={{ '--d': index }}>
      <button type="button" className="atl-flip-in" onClick={onOpen} aria-expanded={open} aria-label={open ? name : `${finish ? labels.finish : `${labels.sample} ${index + 1}`}: ${labels.tap}`} disabled={open}>
        <span className="atl-flip-back" aria-hidden="true">
          <em>{finish ? labels.finish : `${labels.sample} ${String(index + 1).padStart(2, '0')}`}</em>
          <svg viewBox="0 0 40 24"><path d="M3 21 L6 6 L14 13 L20 2 L26 13 L34 6 L37 21 Z" /></svg>
          <b>{labels.tap}</b>
        </span>
        <span className="atl-flip-front">
          <span className="atl-flip-img">
            {p.image ? <img src={p.image} alt="" loading="lazy" /> : <span className="atl-flip-noimg">{name.slice(0, 1)}</span>}
            {!finish && item.match ? <i dir="ltr">{item.match}%</i> : null}
          </span>
          <span className="atl-flip-k">{finish ? pk(item.title) : `${labels.sample} ${String(index + 1).padStart(2, '0')}`}</span>
          <strong>{name}</strong>
          {pk(p.line) && <span className="atl-flip-line">{pk(p.line)}</span>}
          <span className="atl-flip-why">{finish ? pk(item.how) : pk(item.why)}</span>
        </span>
      </button>
      {open && (
        <div className="atl-flip-foot">
          <Link href={`/fragrance/${p.slug}`} className="tlink">{labels.view}</Link>
          {price != null && (
            <button type="button" className="pc-add" onClick={() => onAdd(p, buyVariant)}>
              {buyVariant?.key === '10ml' ? labels.add10 : labels.add} · {money(price)}
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/* ───────────── Result: the set, the reveal and the claim ───────────── */
export function AtelierResult({ creation }) {
  const { lang, settings = {}, money, addItem } = useApp();
  const isAr = lang === 'ar';
  const router = useRouter();
  const event = useEventMode();
  const f = creation.formula;
  const pk = (o) => (o ? (isAr ? o.ar : o.en) : '');
  const samples = creation.samples || [];
  const finish = creation.finish || null;
  const cards = [...samples.map((s) => ({ ...s, kind: 'sample' })), ...(finish ? [{ ...finish, kind: 'finish' }] : [])];
  const claimText = isAr ? settings.atelier_gift_ar : settings.atelier_gift_en;
  const [deep, light] = TONES[f.tone] || TONES.amber;

  const [mine, setMine] = useState(false);
  const [opened, setOpened] = useState(() => new Set());
  const [claimed, setClaimed] = useState(Boolean(creation.reserved));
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
    if (!own) { setOpened(new Set(cards.map((_, i) => i))); return undefined; }
    const timers = cards.map((_, i) => setTimeout(() => setOpened((o) => new Set(o).add(i)), 900 + i * 650));
    return () => timers.forEach(clearTimeout);
  }, [creation.code]); // eslint-disable-line react-hooks/exhaustive-deps

  const allOpen = opened.size >= cards.length;
  const nextGuest = useCallback(() => {
    try { sessionStorage.removeItem(`atelier:${creation.code}`); } catch { /* ignore */ }
    router.push(`${isAr ? '/ar' : ''}/atelier`);
  }, [creation.code, isAr, router]);
  useIdle(event && allOpen, IDLE_MS, nextGuest);

  const L = isAr
    ? { kicker: 'عطورك من الأتيليه', yours: 'عيناتك الأربع', sample: 'عينة', finish: 'اللمسة الأخيرة', tap: 'اضغط لتكشف', view: 'التفاصيل', add: 'أضف إلى السلة', add10: 'أضف 10 مل', character: 'الطابع', claimH: 'احصل على عيناتك', name: 'الاسم', phone: 'رقم واتساب', claim: 'احصل على عيناتي', sending: 'جارٍ الإرسال…', claimErr: 'تعذّر الإرسال، تحقق من الاسم والرقم وحاول مرة أخرى.', doneH: 'تم! عيناتك محجوزة', doneEvent: 'أرِ هذه الشاشة لفريقنا وسيسلّمك عيناتك الآن.', doneOnline: 'سنراسلك على واتساب قريبًا لترتيب عيناتك.', code: 'رمزك', next: 'الضيف التالي', share: 'شارك الرابط', copied: 'تم نسخ الرابط', story: 'احفظ صورة للقصص', saving: 'جارٍ التحضير…', again: 'العب مرة أخرى', own: 'العب لعبة العطور', empty: 'نجهّز مجموعتك قريبًا. اكتشف مجموعتنا في الأثناء.', shop: 'تسوّق المجموعة' }
    : { kicker: 'Your Atelier scents', yours: 'Your four samples', sample: 'Sample', finish: 'The finish', tap: 'Tap to reveal', view: 'Details', add: 'Add to bag', add10: 'Add 10ml', character: 'Character', claimH: 'Claim your samples', name: 'Name', phone: 'WhatsApp number', claim: 'Claim my samples', sending: 'Sending…', claimErr: 'Could not send. Check your name and number and try again.', doneH: 'Done! Your samples are reserved', doneEvent: 'Show this screen to our team and they will hand you your samples now.', doneOnline: 'We will message you on WhatsApp soon to arrange your samples.', code: 'Your code', next: 'Next guest', share: 'Share link', copied: 'Link copied', story: 'Save image for Stories', saving: 'Preparing…', again: 'Play again', own: 'Play the scent game', empty: 'Your set is being prepared. Meanwhile, discover the collection.', shop: 'Shop the collection' };

  const pname = (p) => (isAr ? p.name_ar || p.name : p.name);
  const onAdd = (p, variant) => addItem({ ...p, name: pname(p) }, 1, variant);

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
      if (navigator.share) { await navigator.share({ title, text: isAr ? `هذه عطوري من لعبة الأتيليه في عاليناء: «${title}»` : `My scents from the ALAYNAA'S Atelier game: "${title}"`, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    } catch { /* cancelled */ }
  }

  async function saveStory() {
    setSaving(true);
    try {
      const lines = cards.map((c, i) => ({ k: c.kind === 'finish' ? L.finish : `${L.sample} ${String(i + 1).padStart(2, '0')}`, v: pname(c.product) }));
      const blob = await storyImage({ name: pk(f.name), code: creation.code, lines, isAr });
      const file = new File([blob], `atelier-${creation.code}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: pk(f.name) }); return; }
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = file.name; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    } catch { /* cancelled */ } finally { setSaving(false); }
  }

  return (
    <div className={`atl atl-res atl-game${event ? ' is-event' : ''}`} style={{ '--t1': deep, '--t2': light }}>
      <section className="atl-set-head">
        <p className="atl-kicker">{L.kicker} · <span dir="ltr">{creation.code}</span></p>
        <h1>{pk(f.name)}</h1>
        <p className="atl-alt" dir={isAr ? 'ltr' : 'rtl'}>{isAr ? f.name.en : f.name.ar}</p>
        <p className="atl-story">{pk(creation.story)}</p>
        {f.accords?.length > 0 && <p className="atl-char"><span>{L.character}</span>{f.accords.slice(0, 3).map((x) => pk(x)).join(' · ')}</p>}
      </section>

      {cards.length === 0 ? (
        <section className="atl-done"><p>{L.empty}</p><Link href="/shop" className="btn btn-fill">{L.shop}</Link></section>
      ) : (
        <section className="atl-set" aria-label={L.yours}>
          <ol className="atl-set-grid">
            {cards.map((c, i) => (
              <SetCard
                key={`${c.kind}-${c.product.id}`}
                item={c}
                index={c.kind === 'finish' ? samples.length : i}
                kind={c.kind}
                open={opened.has(i)}
                onOpen={() => setOpened((o) => new Set(o).add(i))}
                isAr={isAr}
                money={money}
                onAdd={onAdd}
                labels={L}
              />
            ))}
          </ol>
        </section>
      )}

      {cards.length > 0 && (
        <section className={`atl-claim${allOpen ? ' is-ready' : ''}`} ref={claimRef} aria-live="polite">
          {claimed ? (
            <div className="atl-claimed">
              <svg className="atl-claimed-mark" viewBox="0 0 40 24" aria-hidden="true"><path d="M3 21 L6 6 L14 13 L20 2 L26 13 L34 6 L37 21 Z" /></svg>
              <h2>{L.doneH}</h2>
              <p>{event ? L.doneEvent : L.doneOnline}</p>
              <p className="atl-claimed-code"><span>{L.code}</span><b dir="ltr">{creation.code}</b></p>
              <ol className="atl-claimed-list">
                {cards.map((c, i) => (
                  <li key={`${c.kind}-${c.product.id}`}><span>{c.kind === 'finish' ? pk(c.title) : `${L.sample} ${i + 1}`}</span><b>{pname(c.product)}</b></li>
                ))}
              </ol>
              {event && <button type="button" className="btn btn-fill atl-next" onClick={nextGuest}>{L.next}</button>}
            </div>
          ) : (
            <form className="atl-claim-form" onSubmit={claim}>
              <h2>{L.claimH}</h2>
              {claimText && <p className="atl-claim-sub">{claimText}</p>}
              <div className="atl-claim-row">
                <label><span>{L.name}</span><input className="inp" required minLength={2} maxLength={100} autoComplete="name" value={form.name} onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))} /></label>
                <label><span>{L.phone}</span><input className="inp" required type="tel" inputMode="tel" dir="ltr" pattern="[+0-9 ()\-]{7,20}" placeholder="+971 50 000 0000" autoComplete="tel" value={form.phone} onChange={(e) => setForm((v) => ({ ...v, phone: e.target.value }))} /></label>
                <input className="atl-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => setForm((v) => ({ ...v, website: e.target.value }))} />
              </div>
              {claimErr && <p className="ct-err">{claimErr}</p>}
              <button type="submit" className="btn btn-fill btn-block" disabled={sending}>{sending ? L.sending : L.claim}</button>
            </form>
          )}
        </section>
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
