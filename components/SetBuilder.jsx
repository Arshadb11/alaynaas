'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { useApp } from './Providers';
import { Icon } from './Chrome';
import { variantOpen } from '@/lib/variants';
import { boxImage } from '@/lib/setBuilder';

/**
 * Build-your-own set (the Discovery Set): the shopper picks N perfumes in one size (rules from
 * product.builder: picks, pickSize, pickCategory, boxes) and a box colour, then adds it as one bag line.
 * Only perfumes whose pick size is in stock can be chosen; the same perfume may be picked more than once.
 * The server re-checks every pick when the order is placed.
 */
export default function SetBuilder({ product, products = [], gallery = [], onPhoto }) {
  const { lang, money, addSet } = useApp();
  const ar = lang === 'ar';
  const b = product.builder;
  const [picks, setPicks] = useState([]); // product ids, in the order chosen
  const [box, setBox] = useState(null);
  const size = String(b.pickSize || '10ml').toLowerCase();

  const options = useMemo(() => products
    .filter((p) => p.category === b.pickCategory && p.slug !== product.slug)
    .map((p) => {
      const v = (p.variants || []).find((x) => String(x.key || x.label).toLowerCase() === size);
      return { ...p, open: Boolean(v) && variantOpen(v) && p.in_stock !== false };
    })
    .sort((x, y) => Number(y.open) - Number(x.open)), [products, b.pickCategory, product.slug, size]);

  const byId = (id) => options.find((o) => o.id === id);
  const full = picks.length >= b.picks;
  const left = b.picks - picks.length;
  const needsBox = (b.boxes || []).length > 0;
  const ready = picks.length === b.picks && (!needsBox || box);
  const name = (p) => (ar && p.name_ar) || p.name;
  const count = (id) => picks.filter((x) => x === id).length;

  const add = (id) => { if (!full) setPicks([...picks, id]); };
  const removeAt = (i) => setPicks(picks.filter((_, k) => k !== i));
  const removeOne = (id) => { const i = picks.lastIndexOf(id); if (i >= 0) removeAt(i); };

  const submit = () => {
    if (!ready) return;
    // the bag shows the chosen box's photo when there is one
    const img = box ? boxImage(product, gallery, box.key) : null;
    addSet(img ? { ...product, image: img.url } : product, picks.map((id) => { const p = byId(id); return { id: p.id, name: p.name, name_ar: p.name_ar }; }), box);
    setPicks([]);
    setBox(null);
  };

  const sizeLabel = b.pickSize || '10ml';
  return (
    <div className="sb" id="build">
      <div className="sb-head">
        <span className="pd-lbl">{ar ? `اختر ${b.picks} عطور · ${sizeLabel}` : `Choose ${b.picks} perfumes · ${sizeLabel}`}</span>
        <span className="sb-count" aria-live="polite">{picks.length} / {b.picks}</span>
      </div>

      <ol className="sb-slots" aria-label={ar ? 'اختياراتك' : 'Your choices'}>
        {Array.from({ length: b.picks }).map((_, i) => {
          const p = picks[i] ? byId(picks[i]) : null;
          return (
            <li key={i} className={p ? 'on' : ''}>
              {p ? (
                <button type="button" onClick={() => removeAt(i)} aria-label={ar ? `إزالة ${name(p)}` : `Remove ${name(p)}`}>
                  <span className="sb-thumb">{p.image && <Image src={p.image} alt="" fill sizes="80px" />}</span>
                  <span className="sb-slot-name">{name(p)}</span>
                  <span className="sb-x" aria-hidden="true"><Icon n="close" size={12} /></span>
                </button>
              ) : (
                <span className="sb-empty" aria-hidden="true">{i + 1}</span>
              )}
            </li>
          );
        })}
      </ol>

      <ul className="sb-list">
        {options.map((p) => {
          const n = count(p.id);
          return (
            <li key={p.id} className={`${n ? 'on' : ''}${p.open ? '' : ' sold'}`.trim()}>
              <button type="button" className="sb-opt" disabled={!p.open || full} onClick={() => add(p.id)}
                aria-label={p.open ? (ar ? `أضف ${name(p)}` : `Add ${name(p)}`) : `${name(p)}: ${ar ? 'نفد حجم 10 مل' : '10ml sold out'}`}>
                <span className="sb-thumb">{p.image && <Image src={p.image} alt="" fill sizes="64px" />}</span>
                <span className="sb-opt-t">
                  <strong>{name(p)}</strong>
                  <em>{p.open ? (p.fragrance_family?.[ar ? 'ar' : 'en'] || '') : (ar ? 'نفد حجم 10 مل' : '10ml sold out')}</em>
                </span>
              </button>
              {n > 0 && (
                <span className="sb-n">
                  <button type="button" onClick={() => removeOne(p.id)} aria-label={ar ? 'أقل' : 'One less'}><Icon n="minus" size={12} /></button>
                  <b>{n}</b>
                  <button type="button" onClick={() => add(p.id)} disabled={full} aria-label={ar ? 'واحد آخر' : 'One more'}><Icon n="plus" size={12} /></button>
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {needsBox && <div className="sb-boxes">
        <span className="pd-lbl">{ar ? 'لون العلبة' : 'Box'}</span>
        <div role="radiogroup" aria-label={ar ? 'لون العلبة' : 'Box colour'}>
          {b.boxes.map((x) => (
            <button key={x.key} type="button" role="radio" aria-checked={box?.key === x.key}
              className={box?.key === x.key ? 'on' : ''} onClick={() => { setBox(x); const img = boxImage(product, gallery, x.key); if (img && onPhoto) onPhoto(img.index); }}>
              <i className={`sb-sw ${x.key}`} aria-hidden="true" />{ar ? x.ar : x.en}
            </button>
          ))}
        </div>
      </div>}

      <button type="button" className="pd-add sb-add" disabled={!ready} onClick={submit}>
        {ready
          ? `${ar ? 'أضف إلى السلة' : 'Add to bag'} · ${money(product.price)}`
          : left > 0
            ? (ar ? (left === 1 ? 'اختر عطرًا واحدًا بعد' : left === 2 ? 'اختر عطرين بعد' : `اختر ${left} عطور بعد`) : `Choose ${left} more`)
            : (ar ? 'اختر لون العلبة' : 'Choose a box')}
      </button>
    </div>
  );
}
