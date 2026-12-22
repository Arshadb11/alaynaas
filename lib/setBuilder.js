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
