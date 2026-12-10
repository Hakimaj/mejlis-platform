import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import DonationFlow from './DonationFlow';
import Seo from './Seo';

export default function GivePage() {
  const { t } = useTranslation();
  const causes = [
    ['general', 'sadaqah', '/campaigns'],
    ['zakat', 'zakat', '/zakat'],
    ['waqf', 'waqf', '/campaigns?fundType=waqf'],
    ['feeding', 'sadaqah', '/campaigns?category=feeding'],
    ['education', 'sadaqah', '/campaigns?category=education'],
    ['emergency', 'emergency', '/campaigns?category=emergency'],
  ] as const;
  return (
    <div className="space-y-6">
      <Seo title={t('giveHub.title')} description={t('giveHub.generalDescription')}/>
      <header><p className="text-sm text-primary">{t('giveHub.kicker')}</p><h1 className="text-3xl font-bold">{t('giveHub.title')}</h1></header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {causes.map(([key, , href]) => <Link key={key} to={href} className="min-h-28 rounded-xl border bg-card p-5 hover:border-primary"><h2 className="font-semibold">{t(`giveHub.causes.${key}.title`)}</h2><p className="mt-2 text-sm text-muted-foreground">{t(`giveHub.causes.${key}.description`)}</p></Link>)}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <section className="rounded-xl border p-5"><h2 className="text-xl font-semibold">{t('giveHub.generalTitle')}</h2><p className="mt-2 text-sm text-muted-foreground">{t('giveHub.generalDescription')}</p><Link to="/membership" className="mt-4 inline-flex min-h-11 items-center rounded-md border px-4 text-sm text-primary">{t('giveHub.membership')}</Link></section>
        <DonationFlow fundType="sadaqah" />
      </div>
    </div>
  );
}
