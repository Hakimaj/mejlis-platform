import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { publicApi } from './api';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { ErrorState } from '@/components/common/ErrorState';
import { EmptyState } from '@/components/common/EmptyState';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { SmartImage } from '@/components/common/SmartImage';

export default function CampaignsPage() {
  const { t, i18n } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const query = useQuery({
    queryKey: ['public-campaigns', params.toString()],
    queryFn: () => publicApi.publicCampaigns({
      q: params.get('q') ?? undefined,
      category: params.get('category') ?? undefined,
      fundType: params.get('fundType') ?? undefined,
      page: 1,
    }),
  });
  const update = (key: string, value: string) => setParams((current) => {
    const next = new URLSearchParams(current);
    if (value) next.set(key, value); else next.delete(key);
    return next;
  });
  return (
    <div className="space-y-5">
      <header><p className="text-sm text-primary">{t('campaignPublic.kicker')}</p><h1 className="text-3xl font-bold">{t('campaignPublic.title')}</h1></header>
      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <form onSubmit={(event) => { event.preventDefault(); update('q', search); }} className="flex gap-2"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('campaignPublic.search')} className="h-11 min-w-0 flex-1 rounded-md border bg-background px-3" /><button className="min-h-11 rounded-md border px-4">{t('common.search')}</button></form>
        <select value={params.get('category') ?? ''} onChange={(event) => update('category', event.target.value)} className="h-11 rounded-md border bg-background px-3"><option value="">All</option>{['building','feeding','zakat','sadaqah','education','emergency'].map((value) => <option key={value} value={value}>{value}</option>)}</select>
      </div>
      {query.isLoading ? <LoadingSkeleton variant="cards" /> : query.isError ? <ErrorState onRetry={() => void query.refetch()} /> : query.data?.items.length === 0 ? <EmptyState title={t('campaignPublic.empty')} /> :
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{query.data?.items.map((campaign: any) => {
          const percent = campaign.goalAmount ? Math.min(100, Math.round(campaign.raisedAmount / campaign.goalAmount * 100)) : 0;
          const name = i18n.language === 'en' ? campaign.titleEn ?? campaign.titleAm : campaign.titleAm;
          return <Link key={campaign.id} to={`/campaigns/${campaign.slug}`} className="overflow-hidden rounded-xl border bg-card hover:border-primary"><SmartImage src={campaign.coverImage} kind="campaign" className="h-44 w-full" aspectRatio="16 / 9" /><div className="p-4"><FundTypeChip fundType={campaign.fundType} /><h2 className="mt-3 font-semibold">{name}</h2><p className="mt-2 h-10 overflow-hidden text-sm text-muted-foreground">{i18n.language === 'en' ? campaign.publicSummaryEn ?? campaign.description : campaign.publicSummaryAm ?? campaign.description}</p><div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${percent}%` }} /></div><p className="mt-2 text-xs">ETB {campaign.raisedAmount.toLocaleString()} / {campaign.goalAmount.toLocaleString()}</p></div></Link>;
        })}</div>}
    </div>
  );
}
