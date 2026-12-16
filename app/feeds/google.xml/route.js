import { getProducts, getProduct, getStoreSettings } from '@/lib/api';
import { SITE_URL, absUrl } from '@/lib/seo';

/**
 * Google Merchant Center product feed (free listings + Shopping), built from live products.
 *   https://www.alaynaas.com/feeds/google.xml
 * One item per size; sizes of the same product share an item_group_id (the product SKU).
 * Item ids are the product SKU plus the size, e.g. ALY-EDP-001-100 and ALY-EDP-001-10.
 * Each size links to its own page state (?size=10ml) so the landing price matches the feed.
 * Refreshes every hour; Merchant Center re-reads it on its schedule (set it to daily).
 */
export const revalidate = 3600;

const BRAND = "ALAYNAA'S";
const CAT_PERFUME = 'Health & Beauty > Personal Care > Cosmetics > Perfume & Cologne';
const CAT_INCENSE = 'Home & Garden > Decor > Home Fragrances > Incense';

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
  // characters XML 1.0 does not allow
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const strip = (h) => String(h || '').replace(/<\/(p|li|h\d)>/gi, '. ').replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/\s+\./g, '.').replace(/\.{2,}/g, '.').trim();
const money = (n) => `${Number(n).toFixed(2)} AED`;
const sizeCode = (s) => String(s || '').replace(/\s*ml$/i, '').replace(/[^a-z0-9]+/gi, '').toUpperCase();
const sizeText = (s) => String(s || '').replace(/(\d+)\s*ml/i, '$1 ml');

function googleCategory(p) {
  return ['bakhoor', 'oud-maattar'].includes(p.category) ? CAT_INCENSE : CAT_PERFUME;
}

/** "Formula 7 Eau de Parfum: Pineapple, Jasmine & Amber" -> "ALAYNAA'S Formula 7 Eau de Parfum 10ml: Pineapple, Jasmine & Amber" */
function itemTitle(p, size, showSize) {
  const base = p.seo?.title || (p.category === 'perfumes' ? `${p.name} Eau de Parfum` : p.name);
  const s = showSize && size && !/^(set|standard)$/i.test(size) ? ` ${size}` : '';
  const withSize = base.includes(':') ? base.replace(':', `${s}:`) : `${base}${s}`;
  return `${BRAND} ${withSize}`.slice(0, 150);
}

function items(p, st) {
  const fee = Number(st.shipping_fee ?? 15);
  const freeOver = Number(st.shipping_free_over ?? 200);
  const days = String(st.delivery_days || '2 - 5').match(/\d+/g) || ['2', '5'];
  const sku = p.sku || `ALY-${p.id}`;
  const variants = (Array.isArray(p.variants) && p.variants.length ? p.variants : [{ key: p.size, label: p.size, price: p.price }])
    .filter((v) => Number(v.price) > 0);
  const multi = variants.length > 1;
  const imgs = [...new Set((p.gallery || [p.image]).map(absUrl).filter(Boolean))];
  const desc = (strip(p.description) || strip(p.short_description) || p.name).slice(0, 5000);
  const link = `${SITE_URL}/fragrance/${p.slug}`;
  const gender = p.gender === 'men' ? 'male' : p.gender === 'women' ? 'female' : 'unisex';

  return variants.map((v) => {
    const size = v.label || v.key || p.size;
    const inStock = p.in_stock !== false && v.in_stock !== false && p.availability !== 'soon';
    const fields = [
      ['g:id', multi ? `${sku}-${sizeCode(size)}` : sku],
      ['g:title', itemTitle(p, size, multi || p.category === 'perfumes')],
      ['g:description', desc],
      ['g:link', multi ? `${link}?size=${encodeURIComponent(v.key || size)}` : link],
      ['g:image_link', imgs[0]],
      ...imgs.slice(1, 11).map((u) => ['g:additional_image_link', u]),
      ['g:availability', inStock ? 'in_stock' : 'out_of_stock'],
      ['g:price', money(v.price)],
      ['g:brand', BRAND],
      ['g:mpn', multi ? `${sku}-${sizeCode(size)}` : sku],
      ['g:condition', 'new'],
      ['g:google_product_category', googleCategory(p)],
      ['g:product_type', [p.category_name, p.fragrance_family?.en].filter(Boolean).join(' > ')],
      ['g:gender', gender],
      ['g:age_group', 'adult'],
      ...(multi ? [['g:item_group_id', sku]] : []),
      ...(size && !/^(set|standard)$/i.test(size) ? [['g:size', sizeText(size)]] : []),
      ...(p.is_set ? [['g:is_bundle', 'yes']] : []),
    ];
    const ship = `<g:shipping><g:country>AE</g:country><g:service>Standard</g:service><g:price>${money(Number(v.price) >= freeOver ? 0 : fee)}</g:price>`
      + `<g:min_handling_time>0</g:min_handling_time><g:max_handling_time>1</g:max_handling_time>`
      + `<g:min_transit_time>${days[0]}</g:min_transit_time><g:max_transit_time>${days[1] || days[0]}</g:max_transit_time></g:shipping>`;
    return `<item>${fields.filter(([, x]) => x !== undefined && x !== null && x !== '').map(([k, x]) => `<${k}>${esc(x)}</${k}>`).join('')}${ship}</item>`;
  });
}

export async function GET() {
  const [list, st] = await Promise.all([getProducts(), getStoreSettings()]);
  const full = (await Promise.all(list.filter((p) => p.slug).map((p) => getProduct(p.slug).catch(() => null)))).filter(Boolean);
  const body = full.flatMap((p) => items(p, st || {})).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${esc((st && st.store_name) || "ALAYNAA'S Perfumes")}</title>
<link>${SITE_URL}</link>
<description>Perfume, bakhoor, oud and perfume oils, delivered across the UAE.</description>
${body}
</channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } });
}
