import { ShopCatalogView } from '@/components/ShopCatalogView';
import { lean, leanProduct } from '@/lib/lean';
import { getProducts, getCategories, getFragranceFamilies } from '@/lib/api';
import { buildMeta, getLang } from '@/lib/seo';
import { SHOP_SEO } from '@/lib/categorySeo';

export async function generateMetadata() {
  const lang = await getLang();
  const ar = lang === 'ar';
  return buildMeta({
    title: SHOP_SEO.title[ar ? 'ar' : 'en'],
    description: SHOP_SEO.description[ar ? 'ar' : 'en'],
    path: '/shop',
  });
}

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp?.q === 'string' ? sp.q.trim().slice(0, 100) : '';
  const category = typeof sp?.category === 'string' ? sp.category.trim().slice(0, 60) : 'all';
  const family = typeof sp?.family === 'string' ? sp.family.trim().slice(0, 60) : 'all';

  const [allProducts, categories, families] = await Promise.all([
    getProducts(),
    getCategories(),
    getFragranceFamilies(),
  ]);

  return (
    <ShopCatalogView
      initialProducts={lean(allProducts)}
      categories={categories}
      families={families}
      initialCategory={category}
      initialFamily={family}
      initialQuery={q}
    />
  );
}
