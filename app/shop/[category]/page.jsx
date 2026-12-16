import { notFound, permanentRedirect } from 'next/navigation';
import { lean, leanProduct } from '@/lib/lean';
import { CategoryView } from '@/components/HouseViews';
import { getProducts, getCategories, getStoreSettings } from '@/lib/api';
import { buildMeta, getLang, ldJson, breadcrumbLd, absUrl, SITE_URL } from '@/lib/seo';
import { categorySeo } from '@/lib/categorySeo';

export async function generateMetadata({ params }) {
  const { category } = await params;
  const [lang, cats, settings] = await Promise.all([getLang(), getCategories(), getStoreSettings()]);
  const c = cats.find((x) => x.slug === category);
  if (!c) return { title: 'Not found', robots: { index: false } };
  const ar = lang === 'ar';
  const seo = categorySeo(category, lang, settings);
  const strip = (s) => String(s || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const desc = seo?.description || strip(ar ? (c.description_ar || c.description) : c.description) || (c.intro?.en || []).join(' ');
  return buildMeta({
    title: seo?.title || (ar ? (c.name_ar || c.name?.ar || c.name?.en) : (c.name?.en || c.name)),
    description: desc,
    image: c.image,
    path: `/shop/${category}`,
  });
}

export default async function Page({ params }) {
  const { category } = await params;
  const lang = await getLang();
  if (category === 'exclusive-creations') permanentRedirect(`${lang === 'ar' ? '/ar' : ''}/exclusive-creations`);
  const [categories, products, settings] = await Promise.all([getCategories(), getProducts(), getStoreSettings()]);
  const c = categories.find((x) => x.slug === category);
  if (!c) notFound();
  const ar = lang === 'ar';
  const name = (ar && c.name_ar) || c.name?.en || c.name;
  const seo = categorySeo(category, lang, settings);
  const base = `${SITE_URL}${ar ? '/ar' : ''}`;
  const inCat = products.filter((p) => p.category === category && p.slug);

  const ld = [
    breadcrumbLd([['Home', '/'], ['Shop', '/shop'], [name, `/shop/${category}`]]),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: seo?.h1 || name,
      url: `${base}/shop/${category}`,
      inLanguage: lang,
      ...(seo?.description ? { description: seo.description } : {}),
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: inCat.length,
        itemListElement: inCat.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${base}/fragrance/${p.slug}`,
          name: (ar && p.name_ar) || p.name,
          ...(absUrl(p.image) ? { image: absUrl(p.image) } : {}),
        })),
      },
    },
    ...(seo?.faq?.length ? [{
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      inLanguage: lang,
      mainEntity: seo.faq.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })),
    }] : []),
  ];

  return (
    <>
      {ld.map((o, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(o) }} />)}
      <CategoryView category={c} products={lean(products)} categories={categories} seo={seo} />
    </>
  );
}
