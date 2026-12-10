import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { publicApi } from './api';
import { formatDate } from '@/lib/calendar';
import { useUiStore } from '@/stores/ui';

export default function PayResultPage() {
  const [params] = useSearchParams();
  const txRef = params.get('tx_ref') ?? '';
  const { t } = useTranslation();
  const language = useUiStore((state) => state.language);
  const calendar = useUiStore((state) => state.calendar);
  const [status, setStatus] = useState<any>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let stopped = false;
    let timer: number;
    let attempts = 0;
    const poll = async () => {
      if (stopped) return;
      try {
        const result = await publicApi.publicDonationStatus(txRef);
        setStatus(result);
        if (result.status !== 'pending') { stopped = true; if (result.status === 'success') localStorage.removeItem('majlis-pending-donation'); return; }
      } catch (caught) { setError(caught instanceof Error ? caught.message : t('giveFlow.error')); }
      attempts += 1;
      if (attempts < 40) timer = window.setTimeout(poll, attempts < 10 ? 3000 : 6000);
    };
    void poll();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [txRef, t]);
  const copy = async () => navigator.clipboard.writeText(txRef);
  if (error) return <div role="alert" className="mx-auto max-w-md rounded-xl border p-5 text-destructive">{error}</div>;
  if (!status) return <div className="mx-auto max-w-md rounded-xl border p-6 text-center"><p className="text-lg font-semibold">{t('payResult.processing')}</p><p className="mt-2 text-sm text-muted-foreground">{txRef}</p></div>;
  if (status.status === 'success') return (
    <article className="mx-auto max-w-xl rounded-xl border bg-card p-5 print:m-0 print:border-0">
      <p className="text-sm text-primary">{t('payResult.thankYou')}</p><h1 className="mt-2 text-3xl font-bold">{t('payResult.success')}</h1>
      <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg border p-4 text-sm"><span>{t('giveFlow.amount')}</span><strong className="text-right">ETB {status.amount.toLocaleString()}</strong><span>{t('campaigns.fields.fundType')}</span><strong className="text-right">{status.fundType}</strong><span>{t('payResult.receipt')}</span><strong className="text-right">{status.receiptNo}</strong><span>{t('payResult.date')}</span><strong className="text-right">{formatDate(new Date(), calendar, language)}</strong></div>
      <div className="mt-5 flex flex-wrap gap-2 print:hidden"><button type="button" onClick={() => window.print()} className="min-h-11 rounded-md border px-4">{t('payResult.print')}</button><Link to="/give" className="min-h-11 rounded-md bg-primary px-4 py-3 text-primary-foreground">{t('payResult.giveAgain')}</Link></div>
    </article>
  );
  return (
    <div className="mx-auto max-w-md rounded-xl border p-6 text-center">
      <h1 className="text-2xl font-bold">{t(`payResult.${status.status}`)}</h1>
      {['failed','cancelled','expired'].includes(status.status) && <Link to="/give" className="mt-5 inline-flex min-h-11 items-center rounded-md bg-primary px-4 text-primary-foreground">{t('payResult.retry')}</Link>}
      {status.status === 'pending' && <><p className="mt-3 text-sm text-muted-foreground">{t('payResult.pendingDescription')}</p><button type="button" onClick={() => void copy()} className="mt-4 min-h-11 rounded-md border px-4">{txRef}</button></>}
    </div>
  );
}
