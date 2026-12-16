import { AtelierComposer } from '@/components/AtelierViews';
import { buildMeta, getLang } from '@/lib/seo';

export async function generateMetadata() {
  const ar = (await getLang()) === 'ar';
  return buildMeta({
    title: ar ? 'الأتيليه: لعبة العطور' : 'The Atelier: The Scent Game',
    description: ar
      ? 'ست أسئلة سريعة تختار لك خمس عينات عطر بحجم 2 مل تشبهك، هدية منا. العب واطلب عيناتك.'
      : "Six quick questions pick five 2ml ALAYNAA'S perfume samples that suit you, complimentary. Play and order your samples.",
    path: '/atelier',
  });
}

export default function Page() { return <AtelierComposer />; }
