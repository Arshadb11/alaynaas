import { HomeView } from '@/components/StoreViews';
import { lean, leanProduct } from '@/lib/lean';
import { getProducts, getCategories, getFragranceFamilies, getFeaturedReviews } from '@/lib/api';
import { buildMeta, siteSeo, getLang, ldJson, absUrl, SITE_URL } from '@/lib/seo';
import { getStoreSettings } from '@/lib/api';

export async function generateMetadata() {
  return buildMeta({ path: '/' });
}

export default async function Home() {
  const [products, categories, families, reviews] = await Promise.all([getProducts(), getCategories(), getFragranceFamilies(), getFeaturedReviews()]);
  // One trimmed list, so the showcase reuses the same objects (the page data then sends each product once)
  const leanAll = lean(products);
  const showcaseProducts = leanAll.filter((p) => p.category === 'eau-de-parfum' || p.category === 'perfumes');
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
      <HomeView products={showcaseProducts.length > 0 ? showcaseProducts : leanAll} allProducts={leanAll} categories={categories} families={families} reviews={reviews} />
    </>
  );
}
