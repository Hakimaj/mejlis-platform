import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { publicApi } from './api';
import DonationFlow from './DonationFlow';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { useUiStore } from '@/stores/ui';
import { SmartImageGallery } from '@/components/common/SmartImageGallery';

export default function CampaignDetailPage() {
  const { slug = '' } = useParams();
  const { t } = useTranslation();
  const language = useUiStore((state) => state.language);
  const [sheetOpen, setSheetOpen] = useState(false);
  const query = useQuery({ queryKey: ['public-campaign', slug], queryFn: () => publicApi.publicCampaign(slug) });
  if (query.isLoading) return <LoadingSkeleton variant="page" />;
  if (query.isError || !query.data) return <ErrorState title={t('campaignPublic.notFound')} onRetry={() => void query.refetch()} />;
  const item = query.data;
  const name = language === 'en' ? item.titleEn ?? item.titleAm : item.titleAm;
  const percent = item.goalAmount ? Math.min(100, Math.round(item.raisedAmount / item.goalAmount * 100)) : 0;
  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <SmartImageGallery images={[item.coverImage, ...(item.galleryImages ?? [])].filter((image): image is string => Boolean(image))} kind="campaign" className="h-64 w-full rounded-xl sm:h-96" aspectRatio="16 / 9" />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <article className="space-y-5">
          <FundTypeChip fundType={item.fundType} />
          <h1 className="text-3xl font-bold">{name}</h1>
          <p className="leading-7">{language === 'en' ? item.publicSummaryEn ?? item.description : item.publicSummaryAm ?? item.description}</p>
          <section className="rounded-xl border p-4"><h2 className="font-semibold">{t('campaignPublic.progress')}</h2><div className="mt-3 h-3 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${percent}%` }} /></div><div className="mt-3 grid grid-cols-2 gap-3 text-sm"><p><strong>ETB {item.raisedAmount.toLocaleString()}</strong><span className="block text-muted-foreground">{t('campaignPublic.raised')}</span></p><p className="text-right"><strong>{percent}%</strong><span className="block text-muted-foreground">{t('campaignPublic.goal')}</span></p></div><p className="mt-2 text-xs text-muted-foreground">{item.donorCount} {t('campaignPublic.donors')}</p></section>
          {item.updates?.length > 0 && <section><h2 className="text-xl font-semibold">{t('campaignPublic.updates')}</h2><div className="mt-3 space-y-3">{item.updates.map((update: any) => <div key={update.id} className="rounded-lg border p-4"><h3 className="font-medium">{update.title}</h3><p className="mt-1 text-sm">{update.content}</p></div>)}</div></section>}
          {Object.keys(item.publicExpenseSummary ?? {}).length > 0 && <section className="rounded-xl border p-4"><h2 className="font-semibold">{t('campaignPublic.fundsUsed')}</h2><div className="mt-3 space-y-2">{Object.entries(item.publicExpenseSummary).map(([category, amount]) => <div key={category} className="flex justify-between text-sm"><span>{category}</span><strong>ETB {(amount as number).toLocaleString()}</strong></div>)}</div></section>}
        </article>
        <aside className="hidden md:block"><DonationFlow campaignId={item.id} fundType={item.fundType} initialAmount={item.minAmount} /></aside>
      </div>
      <button type="button" onClick={() => setSheetOpen(true)} className="fixed inset-x-4 bottom-20 z-40 min-h-12 rounded-md bg-primary text-primary-foreground shadow-lg md:hidden">{t('campaignPublic.donate')}</button>
      {sheetOpen && <div className="fixed inset-0 z-50 bg-black/40 md:hidden" role="dialog" aria-modal="true"><div className="absolute inset-x-0 bottom-0 max-h-[90vh] overflow-y-auto rounded-t-2xl bg-card p-4"><button type="button" onClick={() => setSheetOpen(false)} className="mb-3 min-h-11 w-full rounded-md border">{t('common.close')}</button><DonationFlow campaignId={item.id} fundType={item.fundType} initialAmount={item.minAmount} /></div></div>}
    </div>
  );
}
