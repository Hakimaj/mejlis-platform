import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { publicApi } from './api';
import Seo from './Seo';

export default function MembershipPage() {
  const { t } = useTranslation();
  const [tab,setTab]=useState<'pay'|'join'>('pay');
  const [memberNo,setMemberNo]=useState('');
  const [phone,setPhone]=useState('');
  const [verified,setVerified]=useState<any>(null);
  const [error,setError]=useState('');
  const [selected,setSelected]=useState<string[]>([]);
  const [method,setMethod]=useState('telebirr');

  const lookup=async()=>{
    setError('');
    try{setVerified(await publicApi.membershipLookup({memberNo,phone}));setSelected([]);}catch(caught){setVerified(null);setError(caught instanceof Error?caught.message:t('membership.genericError'));}
  };
  const checkout=async()=>{
    try{
      const result=await publicApi.membershipPay({memberNos:[memberNo],scheduleIds:selected,method,payerPhone:phone});
      localStorage.setItem('majlis-pending-donation',JSON.stringify({txRef:result.txRef,createdAt:new Date().toISOString()}));
      window.location.href=result.checkoutUrl;
    }catch(caught){setError(caught instanceof Error?caught.message:t('membership.genericError'));}
  };
  const [joinName,setJoinName]=useState('');
  const [joinPhone,setJoinPhone]=useState('');
  const [institutionId,setInstitutionId]=useState('');
  const [consent,setConsent]=useState(false);
  const [registration,setRegistration]=useState('');
  const register=async()=>{
    if(!consent||!joinName.trim()||!institutionId)return;
    try{
      const result=await publicApi.membershipRegister({fullNameAm:joinName,phone:joinPhone,institutionId,consent});
      setRegistration(result.reference);
    }catch(caught){setError(caught instanceof Error?caught.message:t('membership.genericError'));}
  };
  const total=(verified?.schedules??[]).filter((item:any)=>selected.includes(item.scheduleId)).reduce((sum:number,item:any)=>sum+item.outstanding,0);

  return <div className="mx-auto max-w-3xl space-y-5">
    <Seo title={t('membership.title')} description={t('membership.registrationSent')}/>
    <h1 className="text-3xl font-bold">{t('membership.title')}</h1>
    <div className="flex gap-2"><button type="button" onClick={()=>setTab('pay')} className={`min-h-11 flex-1 rounded-md border ${tab==='pay'?'border-primary bg-primary/10':''}`}>{t('membership.payTab')}</button><button type="button" onClick={()=>setTab('join')} className={`min-h-11 flex-1 rounded-md border ${tab==='join'?'border-primary bg-primary/10':''}`}>{t('membership.joinTab')}</button></div>
    {tab==='pay'?<>
      <section className="grid gap-3 rounded-xl border p-4 sm:grid-cols-[1fr_1fr_auto]"><input value={memberNo} onChange={event=>setMemberNo(event.target.value)} placeholder={t('membership.memberNo')} className="h-11 rounded-md border px-3"/><input value={phone} onChange={event=>setPhone(event.target.value)} placeholder={t('membership.phone')} className="h-11 rounded-md border px-3"/><button type="button" onClick={()=>void lookup()} className="min-h-11 rounded-md bg-primary px-4 text-primary-foreground">{t('membership.verify')}</button></section>
      {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
      {verified&&<section className="space-y-4 rounded-xl border p-4"><div><p className="font-semibold">{verified.member.maskedName}</p><p className="text-sm text-muted-foreground">{verified.member.homeMasjid}</p></div><div className="space-y-2">{verified.schedules.map((schedule:any)=><label key={schedule.scheduleId} className={`flex min-h-11 items-center justify-between gap-3 rounded-md border p-3 ${schedule.outstanding>0?'border-amber-500':''}`}><span><input type="checkbox" checked={selected.includes(schedule.scheduleId)} onChange={event=>setSelected(current=>event.target.checked?[...current,schedule.scheduleId]:current.filter(id=>id!==schedule.scheduleId))} /> <span className="ml-2">{schedule.nameAm}</span></span><strong>ETB {schedule.outstanding.toLocaleString()}</strong></label>)}</div><div className="grid gap-2 sm:grid-cols-2">{['telebirr','chapa','arifpay','santimpay'].map(item=><label key={item} className="flex min-h-11 items-center gap-2 rounded-md border px-3"><input type="radio" name="method" checked={method===item} onChange={()=>setMethod(item)} />{item}</label>)}</div><div className="flex items-center justify-between border-t pt-4"><strong>{t('membership.total')}: ETB {total.toLocaleString()}</strong><button type="button" disabled={!selected.length} onClick={()=>void checkout()} className="min-h-11 rounded-md bg-primary px-5 text-primary-foreground">{t('membership.pay')}</button></div></section>}
    </>:<section className="space-y-3 rounded-xl border p-4">
      {registration?<div className="rounded-md border border-primary/30 bg-primary/5 p-4"><p className="font-semibold">{t('membership.registrationSent')}</p><p className="mt-1 text-sm">{registration}</p></div>:<>
      <input value={joinName} onChange={event=>setJoinName(event.target.value)} placeholder={t('membership.fullNameAm')} className="h-11 w-full rounded-md border px-3"/>
      <input value={joinPhone} onChange={event=>setJoinPhone(event.target.value)} placeholder={t('membership.phone')} className="h-11 w-full rounded-md border px-3"/>
      <input value={institutionId} onChange={event=>setInstitutionId(event.target.value)} placeholder={t('membership.homeMasjid')} className="h-11 w-full rounded-md border px-3"/>
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={consent} onChange={event=>setConsent(event.target.checked)} />{t('membership.consent')}</label>
      <button type="button" onClick={()=>void register()} className="min-h-11 rounded-md bg-primary px-5 text-primary-foreground">{t('membership.register')}</button>
      </>}
    </section>}
  </div>;
}
