import type { FeeSchedule, Member, MembershipPayment } from '@/types';

const categories = [
  { id:'cat-adult', nameAm:'አዋቂ', nameEn:'Adult', amount:1200 },
  { id:'cat-student', nameAm:'ተማሪ', nameEn:'Student', amount:600 },
  { id:'cat-family', nameAm:'ቤተሰብ', nameEn:'Family', amount:3000 },
  { id:'cat-elder', nameAm:'አረጋዊ', nameEn:'Elder', amount:800 },
];

export const feeSchedules: FeeSchedule[] = [
  {
    id:'fee-ramadan-past', nameAm:'የ2018 ዓ.ም የረመዳን የአባልነት ክፍያ', nameEn:'2018 EC Ramadan Membership Fee',
    periodType:'ramadan', hijriYear:1446, ethiopianYear:2018,
    startDate:'2025-02-20T00:00:00.000Z', endDate:'2025-03-31T00:00:00.000Z',
    dueDate:'2025-03-20T00:00:00.000Z', categories, allowPayMore:true,
    scopeLevel:'region', allocation:{masjidPct:70,zonePct:20,regionPct:10},
    status:'closed', createdBy:'u-super', createdAt:'2025-02-01T00:00:00.000Z', updatedAt:'2025-03-31T00:00:00.000Z',
  },
  {
    id:'fee-ramadan-active', nameAm:'የ2019 ዓ.ም የረመዳን የአባልነት ክፍያ', nameEn:'2019 EC Ramadan Membership Fee',
    periodType:'ramadan', hijriYear:1447, ethiopianYear:2019,
    startDate:'2026-01-20T00:00:00.000Z', endDate:'2026-03-31T00:00:00.000Z',
    dueDate:'2026-02-28T00:00:00.000Z', categories, allowPayMore:true,
    scopeLevel:'region', allocation:{masjidPct:70,zonePct:20,regionPct:10},
    status:'active', createdBy:'u-super', createdAt:'2026-01-10T00:00:00.000Z', updatedAt:'2026-01-10T00:00:00.000Z',
  },
];

const firstNames = ['አህመድ','ሙሳ','ኢብራሂም','ዩሱፍ','አቡበከር','ሀሰን','አይሻ','ፋቲማ','ሰላም','ማርያም'];
const lastNames = ['አሊ','ሙስጠፋ','ሀሰን','አብዱላሂ','ኡስማን','አህመድ'];

export const members: Member[] = Array.from({length:300},(_,i)=>{
  const bahirDar = i < 220;
  const institutionIndex = bahirDar ? (i % 24) : (i % 9);
  const institutionId = bahirDar ? `inst-m-${String(institutionIndex+1).padStart(3,'0')}` :
    i % 3 === 0 ? 'inst-m-r1' : i % 3 === 1 ? 'inst-m-r2' : 'inst-m-r3';
  const category = categories[i % categories.length];
  return {
    id:`member-${i+1}`, memberNo:`AMH-${bahirDar?'BD':'RG'}-${String(i+1).padStart(6,'0')}`,
    fullNameAm:`${firstNames[i%firstNames.length]} ${lastNames[(i*5)%lastNames.length]}`,
    fullNameEn:i%3===0?`Member ${i+1}`:undefined,
    phone:`+2519${String(10000000+i*6151).slice(-8)}`,
    zoneId:bahirDar?'z-bahirdar':i%3===0?'z-north-gondar':i%3===1?'z-south-wollo':'z-east-gojjam',
    institutionId, categoryId:category.id,
    status:i%31===0?'pending':i%47===0?'inactive':'active',
    joinedAt:new Date(2020+(i%6),i%12,1+(i%20)).toISOString(),
  };
});

export const membershipPayments: MembershipPayment[] = members.slice(0,180).map((member,index)=>{
  const category = categories.find(item=>item.id===member.categoryId) ?? categories[0];
  const amount = index%4===0?Math.round(category.amount*0.5):category.amount;
  return {
    id:`mpayment-${index+1}`, memberId:member.id, scheduleId:'fee-ramadan-active', categoryId:category.id,
    amount, status:index%19===0?'failed':'success', source:index%5===0?'offline':'public_site',
    txRef:index%5===0?undefined:`MTX-${Date.now().toString(36)}-${index}`,
    receiptNo:`MR-${String(index+1).padStart(6,'0')}`,
    paidAt:new Date(2026,0,10+(index%45)).toISOString(),
    allocationSnapshot:{
      masjidAmount:Math.round(amount*0.70*100)/100,
      zoneAmount:Math.round(amount*0.20*100)/100,
      regionAmount:Math.round(amount*0.10*100)/100,
    },
  };
});
