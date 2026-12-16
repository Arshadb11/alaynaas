/**
 * Product lists sent to the browser (cards, carousels, filters, "next" links) don't need the heavy
 * product-page fields. Dropping them makes every page's inline data smaller and faster to start.
 * The product being viewed keeps its full data; only lists go through lean().
 */
const HEAVY = ['experience', 'seo', 'notes_pyramid', 'related_products', 'specifications', 'description', 'description_ar', 'bundle_items'];

export const leanProduct = (p) => {
  if (!p || typeof p !== 'object') return p;
  const out = { ...p };
  for (const k of HEAVY) delete out[k];
  return out;
};

export const lean = (list) => (Array.isArray(list) ? list.map(leanProduct) : list);
