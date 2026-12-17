import { getProducts, getCategories, getStoreSettings } from '@/lib/api';
import { SITE_URL } from '@/lib/seo';

/**
 * /llms.txt: a plain summary of the store for AI assistants (ChatGPT, Perplexity, Gemini, Claude...).
 * Built from live products and settings, so prices, products and policies stay current.
 * Format follows the llms.txt proposal: a title, a short summary, then sections of links.
 */
export const revalidate = 3600;

const strip = (h) => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const aed = (n) => `AED ${Number(n).toLocaleString('en-US')}`;

export async function GET() {
  const [products, categories, s] = await Promise.all([getProducts(), getCategories(), getStoreSettings()]);
  const st = s || {};
  const name = st.store_name || "ALAYNAA'S Perfumes";
  const fee = Number(st.shipping_fee ?? 15);
  const freeOver = Number(st.shipping_free_over ?? 200);
  const days = String(st.delivery_days || '2 - 5').replace(/\s*-\s*/, ' to ');
  const refund = Number(st.refund_days) || 7;

  const priceOf = (p) => {
    const v = (Array.isArray(p.variants) ? p.variants : []).filter((x) => x && x.price > 0);
    return v.length > 1 ? v.map((x) => `${x.label || x.key} ${aed(x.price)}`).join(', ') : aed(p.price);
  };
  const byCat = categories
    .filter((c) => c.slug)
    .map((c) => ({ c, items: products.filter((p) => p.category === c.slug && p.slug) }))
    .filter((x) => x.items.length);

  const lines = [
    `# ${name}`,
    '',
    `> ${name} (also written ALAYNAAS) is a fragrance house from Dubai, United Arab Emirates. It makes eau de parfum, bakhoor, oud ma'attar, alcohol-free concentrated perfume oils and discovery sets, sold online at ${SITE_URL} with delivery across the UAE. The site is in English and Arabic (Arabic pages are under ${SITE_URL}/ar).`,
    '',
    '## Key facts',
    `- Based in: Dubai, United Arab Emirates. Ships within the UAE only.`,
    `- Delivery: ${aed(fee)}, free on orders over ${aed(freeOver)}; usually ${days} working days.`,
    `- Payment: cash on delivery.`,
    `- Returns: within ${refund} days of delivery for unopened, sealed items, or for damaged, defective or wrong items. Opened fragrances cannot be returned.`,
    `- Perfume sizes: most eaux de parfum come in 100ml and a 10ml travel size.`,
    `- Free samples: "The Scent Game" (${SITE_URL}/atelier) asks six questions and picks five complimentary 2ml perfume samples.`,
    `- Corporate and bulk gifting is available: ${SITE_URL}/corporate-orders`,
    `- Contact: ${st.support_email || 'estore@alaynaas.com'}${st.support_phone ? `, ${st.support_phone}` : ''}${st.whatsapp_number ? ` (WhatsApp ${st.whatsapp_number})` : ''}. ${st.contact_hours_en || ''}`.trim(),
    '',
    ...byCat.flatMap(({ c, items }) => [
      `## ${c.name?.en || c.name}`,
      ...items.map((p) => `- [${p.name}](${SITE_URL}/fragrance/${p.slug}): ${strip(p.short_description) || (c.name?.en || c.name)} Price: ${priceOf(p)}.${p.in_stock === false ? ' Currently out of stock.' : ''}`),
      '',
    ]),
    '## Guides and pages',
    `- [Shop all fragrances](${SITE_URL}/shop)`,
    `- [Find your fragrance (quiz)](${SITE_URL}/discover)`,
    `- [The Journal: guides and stories](${SITE_URL}/journal)`,
    `- [Our story](${SITE_URL}/story)`,
    `- [Shipping and delivery](${SITE_URL}/policies/shipping)`,
    `- [Returns and refunds](${SITE_URL}/policies/returns)`,
    `- [Contact](${SITE_URL}/contact)`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } });
}
