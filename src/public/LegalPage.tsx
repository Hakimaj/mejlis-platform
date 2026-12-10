import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function LegalPage(){
  const location=useLocation();
  const kind=location.pathname.endsWith('terms')?'terms':'privacy';
  const {t}=useTranslation();
  const key=kind==='terms'?'terms':'privacy';
  return <article className="mx-auto max-w-3xl space-y-4"><h1 className="text-3xl font-bold">{t(`legal.${key}.title`)}</h1><p className="rounded-md border border-amber-500 bg-amber-50 p-3 text-sm text-amber-900">{t('legal.draftNotice')}</p><p className="leading-7">{t(`legal.${key}.body`)}</p><p className="text-sm text-muted-foreground">{t('legal.cookieNotice')}</p></article>;
}
