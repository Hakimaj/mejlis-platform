import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { publicApi } from './api';
import type { FundType } from '@/types';

export default function DonationFlow({
  campaignId,
  fundType = 'sadaqah',
  initialAmount,
  onStarted,
}: {
  campaignId?: string;
  fundType?: FundType;
  initialAmount?: number;
  onStarted?: (txRef: string) => void;
}) {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState(initialAmount ?? 500);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [anonymous, setAnonymous] = useState(false);
  const [showName, setShowName] = useState(false);
  const [message, setMessage] = useState('');
  const [method, setMethod] = useState('telebirr');
  const [terms, setTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const pay = async () => {
    if (submitting) return;
    if (!/^(\+251|0)?9\d{8}$/.test(phone.replace(/\s/g, '')) && !/^(\+251|0)?7\d{8}$/.test(phone.replace(/\s/g, ''))) {
      setError(t('giveFlow.invalidPhone'));
      return;
    }
    if (!terms) {
      setError(t('giveFlow.acceptTerms'));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const result = await publicApi.createPublicDonation({
        campaignId,
        fundType,
        amount,
        donorName: name || undefined,
        donorPhone: phone,
        donorEmail: email || undefined,
        anonymous,
        showNamePublicly: showName,
        message: message || undefined,
        method,
      });
      localStorage.setItem('majlis-pending-donation', JSON.stringify({ txRef: result.txRef, createdAt: new Date().toISOString() }));
      onStarted?.(result.txRef);
      window.location.href = result.checkoutUrl;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('giveFlow.error'));
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 rounded-xl border bg-card p-4 sm:p-5">
      <div className="text-xs text-muted-foreground">{t('giveFlow.step', { step })}</div>
      {step === 1 && <section className="space-y-3">
        <h2 className="font-semibold">{t('giveFlow.amount')}</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[100,500,1000,5000].map((value) => <button type="button" key={value} onClick={() => setAmount(value)} className={`min-h-11 rounded-md border ${amount === value ? 'border-primary bg-primary/10' : ''}`}>{value} ETB</button>)}</div>
        <input type="number" min={10} max={500000} value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="h-11 w-full rounded-md border bg-background px-3" />
        {fundType === 'zakat' && <p className="text-sm text-amber-700">{t('giveFlow.zakatNotice')}</p>}
        <button type="button" onClick={() => setStep(2)} className="min-h-11 w-full rounded-md bg-primary px-4 text-primary-foreground">{t('giveFlow.next')}</button>
      </section>}
      {step === 2 && <section className="space-y-3">
        <h2 className="font-semibold">{t('giveFlow.details')}</h2>
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder={t('giveFlow.nameOptional')} className="h-11 w-full rounded-md border bg-background px-3" />
        <input required value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={t('giveFlow.phoneRequired')} className="h-11 w-full rounded-md border bg-background px-3" />
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder={t('giveFlow.emailOptional')} className="h-11 w-full rounded-md border bg-background px-3" />
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />{t('giveFlow.anonymous')}</label>
        {!anonymous && <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={showName} onChange={(event) => setShowName(event.target.checked)} />{t('giveFlow.showName')}</label>}
        <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder={t('giveFlow.message')} className="min-h-24 w-full rounded-md border bg-background p-3" />
        <div className="flex gap-2"><button type="button" onClick={() => setStep(1)} className="min-h-11 flex-1 rounded-md border">{t('common.back')}</button><button type="button" onClick={() => setStep(3)} className="min-h-11 flex-1 rounded-md bg-primary text-primary-foreground">{t('giveFlow.next')}</button></div>
      </section>}
      {step === 3 && <section className="space-y-3">
        <h2 className="font-semibold">{t('giveFlow.method')}</h2>
        {['telebirr','chapa','arifpay','santimpay','CBE Birr'].map((gateway) => <label key={gateway} className={`flex min-h-11 items-center gap-2 rounded-md border px-3 ${method === gateway ? 'border-primary' : ''}`}><input type="radio" name="method" value={gateway} checked={method === gateway} onChange={() => setMethod(gateway)} />{gateway}</label>)}
        <div className="flex gap-2"><button type="button" onClick={() => setStep(2)} className="min-h-11 flex-1 rounded-md border">{t('common.back')}</button><button type="button" onClick={() => setStep(4)} className="min-h-11 flex-1 rounded-md bg-primary text-primary-foreground">{t('giveFlow.review')}</button></div>
      </section>}
      {step === 4 && <section className="space-y-3">
        <h2 className="font-semibold">{t('giveFlow.review')}</h2>
        <dl className="grid grid-cols-2 gap-2 rounded-md bg-muted/40 p-3 text-sm"><dt>{t('giveFlow.amount')}</dt><dd className="text-right font-semibold">ETB {amount.toLocaleString()}</dd><dt>{t('giveFlow.method')}</dt><dd className="text-right">{method}</dd><dt>{t('campaigns.fields.fundType')}</dt><dd className="text-right">{fundType}</dd></dl>
        <label className="flex min-h-11 items-start gap-2 text-sm"><input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} />{t('giveFlow.terms')}</label>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2"><button type="button" onClick={() => setStep(3)} className="min-h-11 flex-1 rounded-md border">{t('common.back')}</button><button type="button" disabled={submitting} onClick={() => void pay()} className="min-h-11 flex-1 rounded-md bg-primary text-primary-foreground">{submitting ? t('common.loading') : t('giveFlow.pay')}</button></div>
      </section>}
    </div>
  );
}
