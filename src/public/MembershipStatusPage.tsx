import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { publicApi } from './api';

export default function MembershipStatusPage() {
  const { t }=useTranslation();
  const [memberNo,setMemberNo]=useState('');
  const [phone,setPhone]=useState('');
  const [items,setItems]=useState<any[]>([]);
  const [error,setError]=useState('');
  const lookup=async()=>{
    setError('');
    try{setItems(await publicApi.membershipHistory(memberNo,phone));}catch(caught){setItems([]);setError(caught instanceof Error?caught.message:t('membership.genericError'));}
  };
  return <div className="mx-auto max-w-3xl space-y-5"><h1 className="text-2xl font-bold">{t('membership.statusTitle')}</h1><div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><input value={memberNo} onChange={e=>setMemberNo(e.target.value)} placeholder={t('membership.memberNo')} className="h-11 rounded-md border px-3"/><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder={t('membership.phone')} className="h-11 rounded-md border px-3"/><button type="button" onClick={()=>void lookup()} className="min-h-11 rounded-md bg-primary px-4 text-primary-foreground">{t('membership.lookup')}</button></div>{error&&<p role="alert" className="text-destructive">{error}</p>}<div className="space-y-2">{items.map(item=><article key={item.id} className="flex items-center justify-between rounded-lg border p-4"><div><p className="font-semibold">{item.receiptNo||item.txRef}</p><p className="text-xs text-muted-foreground">{item.status}</p></div><strong>ETB {item.amount.toLocaleString()}</strong></article>)}</div></div>;
}
