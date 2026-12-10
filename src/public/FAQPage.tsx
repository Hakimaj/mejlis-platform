import { useTranslation } from 'react-i18next';
import Seo from './Seo';

export default function FAQPage(){
  const {t}=useTranslation();
  const faqs=['donations','zakat','membership','location','receipts'] as const;
  return <div className="mx-auto max-w-3xl space-y-4"><Seo title={t('faq.title')} description={t('faq.title')}/><h1 className="text-3xl font-bold">{t('faq.title')}</h1>{faqs.map(key=><details key={key} className="rounded-lg border p-4"><summary className="min-h-11 cursor-pointer font-semibold">{t(`faq.${key}.q`)}</summary><p className="mt-2 text-sm text-muted-foreground">{t(`faq.${key}.a`)}</p></details>)}</div>;
}
