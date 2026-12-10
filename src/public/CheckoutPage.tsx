import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { publicApi } from './api';
import { useQuery } from '@tanstack/react-query';

export default function CheckoutPage() {
  const { txRef = '' } = useParams();
  const { t } = useTranslation();
  const status = useQuery({ queryKey: ['checkout-status', txRef], queryFn: () => publicApi.publicDonationStatus(txRef) });
  const finish = async (outcome: 'success'|'failed'|'cancelled'|'expired') => {
    await publicApi.publicDonationOutcome(txRef, outcome);
    if (outcome !== 'success') localStorage.removeItem('majlis-pending-donation');
    window.location.href = `/pay/result?tx_ref=${encodeURIComponent(txRef)}`;
  };
  return (
    <div className="mx-auto max-w-md rounded-xl border bg-card p-5">
      <div className="rounded-md bg-amber-100 p-3 text-sm font-semibold text-amber-900">{t('checkout.mockWarning')}</div>
      <h1 className="mt-5 text-2xl font-bold">{t('checkout.title')}</h1>
      {status.data && <div className="mt-4 space-y-2 text-sm"><p>{status.data.campaignTitle ?? t('checkout.general')}</p><p className="text-2xl font-bold">ETB {status.data.amount?.toLocaleString()}</p><p className="text-muted-foreground">{txRef}</p></div>}
      <div className="mt-6 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => void finish('success')} className="min-h-11 rounded-md bg-green-700 text-white">{t('checkout.success')}</button>
        <button type="button" onClick={() => void finish('failed')} className="min-h-11 rounded-md border text-destructive">{t('checkout.failed')}</button>
        <button type="button" onClick={() => void finish('cancelled')} className="min-h-11 rounded-md border">{t('checkout.cancelled')}</button>
        <button type="button" onClick={() => void finish('expired')} className="min-h-11 rounded-md border">{t('checkout.expired')}</button>
      </div>
      <button type="button" onClick={() => window.location.href = `/pay/result?tx_ref=${encodeURIComponent(txRef)}`} className="mt-3 min-h-11 w-full rounded-md border">{t('checkout.pending')}</button>
    </div>
  );
}
