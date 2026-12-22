/**
 * Build-your-own sets (the Discovery Set): helpers shared by the bag, cart and checkout.
 * The rules themselves (how many picks, size, allowed category, box colours) come from the API
 * as product.builder; the server re-checks every order.
 */

/** Is this product built by the shopper (so it can't be added with a plain "Add" button)? */
export const isBuildable = (p) => Boolean(p && (p.builder || p.has_builder));

/** One line of text for a set's contents: "Formula 7, Lost Summer, After Dark, Oud Smoke · White box". */
export function setContentsText(item, ar = false) {
  if (!item || !Array.isArray(item.picks) || !item.picks.length) return '';
  const names = item.picks.map((p) => (ar && p.name_ar) || p.name);
  const box = item.box ? (ar ? item.box.ar : item.box.en) : '';
  return [names.join(ar ? '، ' : ', '), box].filter(Boolean).join(' · ');
}

/**
 * The product photo for a box colour, uploaded in Admin > Products > Images:
 * a photo whose caption (alt text) or file name says "White box" / "Black box" (white-box.jpg, black_box.png...).
 * Returns { index, url } in the gallery, or null when there is no such photo.
 */
export function boxImage(product, gallery, key) {
  if (!key || !Array.isArray(gallery)) return null;
  const re = new RegExp(`\\b${key}[\\s_-]*box\\b`, 'i');
  const meta = Array.isArray(product?.images) ? product.images : [];
  for (let i = 0; i < gallery.length; i += 1) {
    const url = gallery[i];
    const m = meta.find((x) => x && x.url === url);
    let file = String(url || '').split('?')[0].split('/').pop() || '';
    try { file = decodeURIComponent(file); } catch { /* keep as is */ }
    if (re.test(m?.alt_text || '') || re.test(file)) return { index: i, url };
  }
  return null;
}
