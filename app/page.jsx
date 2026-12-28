import HomeV2 from '@/components/HomeV2';
import { lean, leanProduct } from '@/lib/lean';
import { getProducts, getProduct, getFeaturedReviews, getJournal } from '@/lib/api';
import { buildMeta, siteSeo, getLang, ldJson, absUrl, SITE_URL } from '@/lib/seo';
import { getStoreSettings } from '@/lib/api';

export async function generateMetadata() {
  return buildMeta({ path: '/' });
}

export default async function Home() {
  const [products, reviews, journal] = await Promise.all([getProducts(), getFeaturedReviews(), getJournal()]);
  // One trimmed list, so the showcase reuses the same objects (the page data then sends each product once)
  const leanAll = lean(products);
  // The homepage shelf and spotlights show notes, scent family and gallery photos, which the list API leaves out
  const details = await Promise.all(leanAll.filter((p) => p.category === 'perfumes').map((p) => getProduct(p.slug).catch(() => null)));
  for (const d of details.filter(Boolean)) {
    const item = leanAll.find((x) => x.slug === d.slug);
    if (item) Object.assign(item, { notes: d.notes, note_items: d.note_items, fragrance_family: d.fragrance_family, gallery: d.gallery, short_description_ar: d.short_description_ar });
  }
  const [settings, lang] = await Promise.all([getStoreSettings(), getLang()]);
  const site = await siteSeo(lang);
  const sameAs = ['social_instagram', 'social_facebook', 'social_tiktok', 'social_youtube', 'social_x', 'social_snapchat']
    .map((k) => settings?.[k]).filter((v) => typeof v === 'string' && /^https?:\/\//.test(v));
  const ld = [
    {
      // OnlineStore (a kind of Organization): who we are, how to reach us, and the store-wide return policy.
      // Read by Google (knowledge panel, merchant info) and by AI assistants.
      '@context': 'https://schema.org',
      '@type': 'OnlineStore',
      '@id': `${SITE_URL}/#organization`,
      name: site.name,
      alternateName: ['ALAYNAAS', 'Alaynaas Perfumes'],
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: absUrl('/images/logo-512.png'), width: 512, height: 512 },
      image: absUrl('/images/logo-512.png'),
      description: site.description,
      slogan: settings?.store_tagline || undefined,
      email: settings?.support_email || undefined,
      telephone: settings?.support_phone || undefined,
      address: {
        '@type': 'PostalAddress',
        addressLocality: String(settings?.store_address || 'Dubai').split(',')[0].trim() || 'Dubai',
        addressRegion: 'Dubai',
        addressCountry: 'AE',
      },
      areaServed: { '@type': 'Country', name: 'United Arab Emirates' },
      knowsLanguage: ['en', 'ar'],
      contactPoint: [{
        '@type': 'ContactPoint',
        contactType: 'customer service',
        email: settings?.support_email || undefined,
        telephone: settings?.support_phone || undefined,
        areaServed: 'AE',
        availableLanguage: ['English', 'Arabic'],
        hoursAvailable: {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
          opens: '10:00',
          closes: '19:00',
        },
      }],
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'AE',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: Number(settings?.refund_days) || 7,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/ReturnFeesCustomerResponsibility',
        merchantReturnLink: `${SITE_URL}/policies/returns`,
      },
      ...(sameAs.length ? { sameAs } : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: site.name,
      url: SITE_URL,
      inLanguage: ['en', 'ar'],
      publisher: { '@id': `${SITE_URL}/#organization` },
      potentialAction: { '@type': 'SearchAction', target: `${SITE_URL}/shop?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
    },
  ];
  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(o) }} />)}
      {/* Previous homepage: HomeView in components/StoreViews.jsx (kept for rollback) */}
      <HomeV2 products={leanAll} reviews={reviews} journal={journal} />
    </>
  );
}
