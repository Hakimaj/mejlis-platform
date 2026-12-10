import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { publicApi } from './api';
import DonationFlow from './DonationFlow';
import { calculateZakat } from '@/lib/zakat';

export default function ZakatPage() {
  const { t } = useTranslation();
  const campaigns = useQuery({ queryKey: ['public-zakat-campaigns'], queryFn: () => publicApi.publicCampaigns({ fundType: 'zakat', pageSize: 50 }) });
  const [values, setValues] = useState({ cash: 0, bank: 0, goldGrams: 0, goldPricePerGram: 6000, silverGrams: 0, silverPricePerGram: 70, inventory: 0, moneyOwed: 0, investments: 0, debts: 0 });
  const [payAmount, setPayAmount] = useState<number>();
  const result = calculateZakat(values, 550000);
  const set = (key: keyof typeof values, value: number) => setValues((current) => ({ ...current, [key]: value }));
  return (
    <div className="space-y-6">
      <header><p className="text-sm text-primary">{t('zakat.kicker')}</p><h1 className="text-3xl font-bold">{t('zakat.title')}</h1><p className="mt-3 max-w-3xl text-sm text-muted-foreground">{t('zakat.guidance')}</p></header>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border p-5"><h2 className="text-xl font-semibold">{t('zakat.calculator')}</h2><div className="mt-4 grid grid-cols-2 gap-3">{[
          ['cash','cash'],['bank','bank'],['goldGrams','goldGrams'],['goldPricePerGram','goldPrice'],['silverGrams','silverGrams'],['silverPricePerGram','silverPrice'],['inventory','inventory'],['moneyOwed','moneyOwed'],['investments','investments'],['debts','debts']
        ].map(([key,label]) => <label key={key} className="text-xs"><span className="mb-1 block">{t(`zakat.fields.${label}`)}</span><input type="number" min={0} value={values[key as keyof typeof values]} onChange={(event) => set(key as keyof typeof values, Number(event.target.value))} className="h-11 w-full rounded-md border px-3" /></label>)}</div></section>
        <section className="rounded-xl border p-5"><h2 className="text-xl font-semibold">{t('zakat.result')}</h2><dl className="mt-4 space-y-2 text-sm"><div className="flex justify-between"><dt>{t('zakat.netWealth')}</dt><dd>ETB {result.netZakatable.toLocaleString()}</dd></div><div className="flex justify-between"><dt>{t('zakat.nisab')}</dt><dd>ETB {result.nisabValue.toLocaleString()}</dd></div><div className="flex justify-between border-t pt-3 text-lg font-bold"><dt>{t('zakat.due')}</dt><dd>ETB {result.zakat.toLocaleString()}</dd></div></dl>{result.aboveNisab && <button type="button" onClick={() => setPayAmount(Math.round(result.zakat))} className="mt-5 min-h-11 w-full rounded-md bg-primary text-primary-foreground">{t('zakat.payThis')}</button>}<p className="mt-4 text-xs text-muted-foreground">{t('zakat.scholarNotice')}</p></section>
      </div>
      {payAmount && <DonationFlow fundType="zakat" initialAmount={payAmount} />}
      <section><h2 className="text-xl font-semibold">{t('zakat.campaigns')}</h2><div className="mt-3 grid gap-3 sm:grid-cols-2">{campaigns.data?.items.map((campaign: any) => <a key={campaign.id} href={`/campaigns/${campaign.slug}`} className="rounded-xl border p-4"><h3 className="font-semibold">{campaign.titleAm}</h3><p className="mt-1 text-sm text-muted-foreground">{campaign.publicSummaryAm ?? campaign.description}</p></a>)}</div></section>
      <section className="rounded-xl border p-5"><h2 className="font-semibold">{t('zakat.generalFund')}</h2><DonationFlow fundType="zakat" /></section>
    </div>
  );
}
