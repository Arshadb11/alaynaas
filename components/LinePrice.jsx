'use client';
import { useApp } from './Providers';
import { lineDiscount } from '@/lib/coupon';

/** A bag line's price; struck through with the reduced price under it when the applied coupon covers it. */
export default function LinePrice({ item }) {
  const { t, lang, money, coupon } = useApp();
  const full = item.price * item.qty;
  const off = lineDiscount(coupon, item);
  if (!item.price) return <span>{t.cart.free}</span>;
  if (!(off > 0)) return <span>{money(full)}</span>;
  return (
    <span className="ck-ms-price">
      <s aria-label={lang === 'ar' ? 'السعر الأصلي' : 'Original price'}>{money(full)}</s>
      <b>{full - off > 0 ? money(full - off) : t.cart.free}</b>
    </span>
  );
}
