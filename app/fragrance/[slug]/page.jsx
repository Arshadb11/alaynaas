import { notFound } from 'next/navigation';
import { lean, leanProduct } from '@/lib/lean';
import { FragranceView } from '@/components/StoreViews';
import { getProduct, getProducts, getProductReviews, getStoreSettings, getJournal } from '@/lib/api';
import { entriesForProduct } from '@/lib/related';
import { productQa } from '@/lib/productQa';
import { buildMeta, getLang, absUrl, ldJson, breadcrumbLd, SITE_URL } from '@/lib/seo';

const isGenericSeo = (d) => !d || (String(d).length < 70 && /by alaynaa'?s parfums\.?$/i.test(String(d).trim()));
const realSeoDesc = (seo) => (isGenericSeo(seo?.description) ? '' : seo.description);

/** Keep a Google description within ~160 characters, ending on a full sentence when possible. */
const fit = (t, n = 160) => {
  const x = String(t || '').replace(/\s+/g, ' ').trim();
  if (x.length <= n) return x;
  const cut = x.slice(0, n);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('، '), cut.lastIndexOf('! '));
  return end > 90 ? cut.slice(0, end + 1) : `${cut.slice(0, n - 1).replace(/\s+\S*$/, '')}…`;
};

/* Title, description, keywords and social card come from the product's SEO fields in the admin
   (Products > SEO). Arabic visitors get an Arabic title and description.
   Titles drop the "| store name" ending when it would make them longer than Google shows (about 60 characters). */
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [p, st] = await Promise.all([getProduct(slug), getStoreSettings()]);
  if (!p) return { title: 'Fragrance not found', robots: { index: false } };
  const ar = (await getLang()) === 'ar';
  const seo = p.seo || {};
  const brand = (st && st.store_name) || "ALAYNAA'S Perfumes";
  const family = p.fragrance_family ? (ar ? p.fragrance_family.ar : p.fragrance_family.en) : '';
  const isPerfume = p.category === 'perfumes';

  // Price line used when the admin has not written a real SEO description
  const v = Array.isArray(p.variants) ? p.variants.filter((x) => x && x.price > 0) : [];
  const n = (x) => Number(x).toLocaleString('en-US');
  const arSize = (l) => String(l || '').replace(/(\d+)\s*ml/i, '$1 مل');
  const priceEn = v.length > 1 ? `${v.map((x) => `${x.label || x.key} AED ${n(x.price)}`).join(', ')}.` : p.price ? `AED ${n(p.price)}.` : '';
  const priceAr = v.length > 1 ? `${v.map((x) => `${arSize(x.label || x.key)} بسعر ${n(x.price)} درهم`).join('، ')}.` : p.price ? `السعر ${n(p.price)} درهم.` : '';

  let title;
  let description;
  if (ar) {
    const fam = family ? family.split(' · ').join(' و') : '';
    title = isPerfume
      ? `عطر ${p.name}${fam ? `: ${fam}` : ''}`
      : `${p.name}${p.category_name_ar ? ` | ${p.category_name_ar}` : ''}`;
    description = fit([p.short_description_ar || '', priceAr, 'التوصيل لكل الإمارات.'].filter(Boolean).join(' '));
  } else {
    title = seo.title || (isPerfume ? `${p.name} Eau de Parfum` : p.name);
    description = fit(realSeoDesc(seo) || [p.short_description || p.impression?.en || '', priceEn, 'Delivered across the UAE.'].filter(Boolean).join(' '));
  }
  const long = `${title} | ${brand}`.length > 62;
  const keywords = [seo.keywords, family, p.category_name, p.brand?.name].filter(Boolean).join(', ') || undefined;
  return buildMeta({
    title,
    absoluteTitle: long,
    description,
    keywords,
    image: p.image,
    path: `/fragrance/${slug}`,
    type: 'website',
  });
}

export default async function Page({ params, searchParams }) {
  const { slug } = await params;
  const sp = await searchParams;
  const initialSize = typeof sp?.size === 'string' ? sp.size.slice(0, 12) : '';
  const [product, all, reviews, journalAll] = await Promise.all([getProduct(slug), getProducts(), getProductReviews(slug), getJournal()]);
  if (!product) {
    // Listed but not loaded: the API failed, so let it error (retryable) rather than tell Google it is gone
    if (all.some((x) => x.slug === slug)) throw new Error(`Product ${slug} could not be loaded`);
    notFound();
  }
  const pool = product ? all.filter((x) => x.category === product.category) : [];
  const next = product && pool.length > 1 ? pool[(pool.findIndex((x) => x.id === product.id) + 1) % pool.length] : null;
  const leanAll = lean(all);

  /* Structured data for Google: price, stock, delivery + return terms (from Admin > Settings),
     rating and written reviews (approved ones only), notes and fragrance family. */
  let jsonLd = null;
  let faqLd = null;
  if (product) {
    const ar = (await getLang()) === 'ar';
    const st = (await getStoreSettings()) || {};
    const base = product.seo?.schema && typeof product.seo.schema === 'object' ? product.seo.schema : {};
    const sum = reviews?.summary;
    const url = `${SITE_URL}${ar ? '/ar' : ''}/fragrance/${slug}`;
    const brandName = product.brand?.name || st.store_name || 'ALAYNAAS';
    const days = String(st.delivery_days || '2 - 5').match(/\d+/g) || ['2', '5'];
    const refund = Number(st.refund_days) || 7;
    const strip = (v) => String(v || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    const desc = strip((ar && (product.short_description_ar || product.description_ar)) || realSeoDesc(product.seo) || product.short_description || product.description) || undefined;

    const offerBase = {
      '@type': 'Offer',
      url,
      priceCurrency: product.currency?.code || 'AED',
      availability: product.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      priceValidUntil: `${new Date().getFullYear() + 1}-12-31`,
      seller: { '@type': 'Organization', name: st.store_name || 'ALAYNAAS' },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'AE',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: refund,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
      },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: Number(st.shipping_fee) || 0, currency: 'AED' },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'AE' },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: Number(days[0]), maxValue: Number(days[1] || days[0]), unitCode: 'DAY' },
        },
      },
    };
    const variants = Array.isArray(product.variants) ? product.variants.filter((v) => v && v.price > 0) : [];
    const offers = variants.length > 1
      ? variants.map((v) => ({
        ...offerBase,
        name: v.label || v.key,
        price: v.price,
        url: `${url}?size=${encodeURIComponent(v.key || v.label)}`,
        ...(product.sku ? { sku: `${product.sku}-${String(v.key || v.label).replace(/ml$/i, '')}` } : {}),
        ...(v.in_stock === false ? { availability: 'https://schema.org/OutOfStock' } : {}),
      }))
      : { ...offerBase, price: product.price };

    const notes = product.notes || {};
    const props = [
      ['Top notes', notes.top], ['Heart notes', notes.heart], ['Base notes', notes.base],
    ].filter(([, v]) => Array.isArray(v) && v.length).map(([name, v]) => ({ '@type': 'PropertyValue', name, value: v.join(', ') }));
    const fam = product.fragrance_family?.en;
    if (fam) props.push({ '@type': 'PropertyValue', name: 'Fragrance family', value: fam });

    const written = (reviews?.reviews || []).slice(0, 5).map((r) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: r.name || 'Customer' },
      reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 },
      ...(r.title ? { name: r.title } : {}),
      ...(r.body ? { reviewBody: r.body } : {}),
      ...(r.created_at ? { datePublished: String(r.created_at).slice(0, 10) } : {}),
    }));

    jsonLd = {
      '@context': 'https://schema.org/',
      '@type': 'Product',
      ...base,
      '@id': `${url}#product`,
      name: (ar && product.name_ar) || product.name,
      url,
      inLanguage: ar ? 'ar' : 'en',
      image: [...new Set((product.gallery || []).map(absUrl).filter(Boolean))],
      description: desc,
      brand: { '@type': 'Brand', name: brandName },
      ...(product.sku ? { sku: product.sku } : {}),
      ...(product.size ? { size: product.size } : {}),
      ...(fam ? { category: fam } : {}),
      ...(props.length ? { additionalProperty: props } : {}),
      offers,
      ...(sum?.count > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: Number(sum.average).toFixed(1), reviewCount: sum.count, bestRating: 5, worstRating: 1 } } : {}),
      ...(written.length ? { review: written } : {}),
    };
    const qa = productQa(product, ar ? 'ar' : 'en');
    if (qa.length) faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: ar ? 'ar' : 'en', mainEntity: qa.map((x) => ({ '@type': 'Question', name: x.q.replace(/[\u2068\u2069]/g, ''), acceptedAnswer: { '@type': 'Answer', text: x.a.replace(/[\u2068\u2069]/g, '') } })) };
  }

  return (
    <>
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(faqLd) }} />}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />}
      {product && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: ldJson(breadcrumbLd([
            ['Home', '/'],
            ['Shop', '/shop'],
            ...(product.category && product.category_name ? [[product.category_name, `/shop/${product.category}`]] : []),
            [product.name, `/fragrance/${slug}`],
          ])) }}
        />
      )}
      <FragranceView key={slug} initialSize={initialSize} product={product} products={leanAll} next={next ? leanAll.find((x) => x.id === next.id) || null : null} journal={product ? entriesForProduct(product, journalAll) : []} />
    </>
  );
}
