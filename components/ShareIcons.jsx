'use client';
import { useEffect, useState } from 'react';
import { useApp } from './Providers';

/* ───────── Share: copy link, WhatsApp, email (icons only) ───────── */
const SHARE_ICONS = {
  link: <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L11.5 6M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.7-1.6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="1" /><path d="M3.5 6.5l8.5 7 8.5-7" /></>,
};
const WA_PATH = 'M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.4 4.8 5-1.3A9.8 9.8 0 1 0 12 2.2zm0 17.9a8.1 8.1 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.1 8.1 0 1 1 12 20.1zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z';

export default function ShareIcons({ text, className = '' }) {
  const { lang, notify } = useApp();
  const ar = lang === 'ar';
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState('');
  useEffect(() => { setUrl(window.location.origin + window.location.pathname); }, []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement('textarea');
      el.value = url; document.body.appendChild(el); el.select();
      try { document.execCommand('copy'); } catch { /* nothing else to try */ }
      el.remove();
    }
    setCopied(true);
    notify(ar ? 'تم نسخ الرابط' : 'Link copied');
    setTimeout(() => setCopied(false), 2000);
  };
  const svg = (d) => <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
  return (
    <div className={`pd-share ${className}`.trim()} role="group" aria-label={ar ? 'مشاركة' : 'Share'}>
      <button type="button" onClick={copy} aria-label={ar ? 'نسخ الرابط' : 'Copy link'} title={ar ? 'نسخ الرابط' : 'Copy link'}>
        {svg(copied ? SHARE_ICONS.check : SHARE_ICONS.link)}
      </button>
      <a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer" aria-label={ar ? 'مشاركة عبر واتساب' : 'Share on WhatsApp'} title="WhatsApp">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d={WA_PATH} /></svg>
      </a>
      <a href={`mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`} aria-label={ar ? 'مشاركة عبر البريد الإلكتروني' : 'Share by email'} title={ar ? 'البريد الإلكتروني' : 'Email'}>
        {svg(SHARE_ICONS.mail)}
      </a>
    </div>
  );
}
