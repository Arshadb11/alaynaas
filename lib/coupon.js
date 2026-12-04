// Coupon maths shared by the cart drawer, cart page and checkout. The server recalculates everything on the order.

/** Bag totals after an applied coupon ({ discount, free_shipping }). */
export function withCoupon(totals, coupon) {
  if (!coupon) return totals;
  const discount = Math.min(totals.subtotal, Number(coupon.discount) || 0);
  const shipping = coupon.free_shipping ? 0 : totals.shipping;
  return { ...totals, discount, shipping, total: Math.max(0, totals.subtotal - discount + shipping) };
}

/** How much of an applied coupon falls on one bag line (the API returns it per product and size). */
export function lineDiscount(coupon, item) {
  if (!coupon?.lines?.length || item.samples) return 0;
  const id = Number(item.productId || parseInt(item.id, 10));
  const hit = coupon.lines.find((l) => Number(l.id) === id && (l.variant || null) === (item.variant || null));
  return Math.min(item.price * item.qty, Number(hit?.discount) || 0);
}
