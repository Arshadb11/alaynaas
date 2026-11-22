// Size variants ({ key, label, price, in_stock }) come from the API. in_stock is per size:
// a perfume can have its 10ml in stock while the 100ml is sold out. Missing in_stock means buyable.

export const variantOpen = (v) => !v || v.in_stock !== false;

// Index of the first size that can be bought (0 when none can, so the page still shows a price)
export function firstOpenIndex(variants) {
  if (!Array.isArray(variants) || !variants.length) return 0;
  const i = variants.findIndex(variantOpen);
  return i < 0 ? 0 : i;
}

// The size to put in the bag: the one asked for when it is in stock, else the first one that is
export function pickVariant(product, variant) {
  const list = Array.isArray(product?.variants) ? product.variants : [];
  if (variant && variantOpen(variant)) return variant;
  return list.find(variantOpen) || variant || list[0];
}

export const soldOutText = (isAr) => (isAr ? 'نفدت الكمية' : 'Sold out');
