import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { publicApi } from './api';
import { formatDate } from '@/lib/calendar';
import { useUiStore } from '@/stores/ui';

export default function ReceiptPage() {
  const { t } = useTranslation();
  const [txRef, setTxRef] = useState('');
  const [phone, setPhone] = useState('');
  const [receipt, setReceipt] = useState<any>(null);
  const [error, setError] = useState('');
  const language = useUiStore((state) => state.language);
  const calendar = useUiStore((state) => state.calendar);
  const lookup = async () => {
    setError('');
    try { setReceipt(await publicApi.publicReceipt(txRef, phone)); } catch { setReceipt(null); setError(t('receipt.notFound')); }
  };
  return <div className="mx-auto max-w-xl space-y-5 print:max-w-none">
    <h1 className="text-2xl font-bold">{t('receipt.title')}</h1>
    <div className="grid gap-3 sm:grid-cols-2"><input value={txRef} onChange={(event) => setTxRef(event.target.value)} placeholder={t('receipt.txRef')} className="h-11 rounded-md border px-3" /><input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t('receipt.phone')} className="h-11 rounded-md border px-3" /></div>
    <button type="button" onClick={() => void lookup()} className="min-h-11 rounded-md bg-primary px-4 text-primary-foreground">{t('receipt.lookup')}</button>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {receipt && <article className="rounded-xl border p-5"><h2 className="text-xl font-bold">{t('receipt.title')}</h2><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><dt>{t('receipt.number')}</dt><dd className="text-right font-semibold">{receipt.receiptNo}</dd><dt>{t('giveFlow.amount')}</dt><dd className="text-right">ETB {receipt.amount.toLocaleString()}</dd><dt>{t('campaigns.fields.fundType')}</dt><dd className="text-right">{receipt.fundType}</dd><dt>{t('payResult.date')}</dt><dd className="text-right">{formatDate(receipt.createdAt, calendar, language)}</dd></dl><button type="button" onClick={() => window.print()} className="mt-5 min-h-11 rounded-md border px-4 print:hidden">{t('payResult.print')}</button></article>}
  </div>;
}
