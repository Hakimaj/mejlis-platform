export function allocateMembershipAmount(amount:number, masjidPct:number, zonePct:number, regionPct:number){
  if(masjidPct+zonePct+regionPct!==100) throw new Error('Allocation must sum to 100');
  const masjid=Math.round(amount*masjidPct)/100;
  const zone=Math.round(amount*zonePct)/100;
  const cents=Math.round(amount*100);
  const remainder=cents-Math.round(masjid*100)-Math.round(zone*100);
  const region=remainder/100;
  return {masjidAmount:masjid,zoneAmount:zone,regionAmount:region};
}

export function maskMemberName(fullName:string){
  return fullName.split(' ').map((part,index)=>index===0?`${part[0]??''}*****`:`${part[0]??''}****`).join(' ');
}

export function generateMemberNumber(zoneCode:string,index:number){
  return `AMH-${zoneCode}-${String(index).padStart(6,'0')}`;
}

export function membershipLookupLock(count:number, now:number){
  return count >= 5 ? { locked:true, lockedUntil:now + 15*60*1000 } : { locked:false, lockedUntil:0 };
}
