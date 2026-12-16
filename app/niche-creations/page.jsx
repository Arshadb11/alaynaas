import { permanentRedirect } from 'next/navigation';
import { getLang } from '@/lib/seo';

export default async function Page() {
  permanentRedirect(`${(await getLang()) === 'ar' ? '/ar' : ''}/exclusive-creations`);
}
