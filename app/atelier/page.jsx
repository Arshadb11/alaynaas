import { AtelierComposer } from '@/components/AtelierViews';
import { buildMeta, getLang } from '@/lib/seo';

export async function generateMetadata() {
  const ar = (await getLang()) === 'ar';
  return buildMeta({
    title: ar ? 'الأتيليه: لعبة العطور' : 'The Atelier: The Scent Game',
    description: ar
      ? 'ست أسئلة سريعة تختار لك أربعة عطور من عاليناء لتجرّبها، ومعها بخور أو معطّر عود. العب واحصل على عيناتك.'
      : "Six quick questions pick four ALAYNAA'S perfumes for you to try, plus a bakhoor or oud ma'attar to finish. Play and claim your samples.",
    path: '/atelier',
  });
}

export default function Page() { return <AtelierComposer />; }
