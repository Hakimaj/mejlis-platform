import { describe,it,expect } from 'vitest';
import { allocateMembershipAmount,maskMemberName,generateMemberNumber,membershipLookupLock } from '@/lib/membership';

describe('membership utilities',()=>{
  it('masks lookup names and generic member numbers',()=>{
    expect(maskMemberName('ሙሳ አሊ')).toBe('ሙ***** አ****');
    expect(generateMemberNumber('BD',123)).toBe('AMH-BD-000123');
  });
  it('allocates 70/20/10 with remainder to masjid',()=>{
    expect(allocateMembershipAmount(333,70,20,10)).toEqual({masjidAmount:233.1,zoneAmount:66.6,regionAmount:33.3});
  });
  it('rejects allocations not totaling 100',()=>{
    expect(()=>allocateMembershipAmount(100,60,20,10)).toThrow();
  });
  it('locks lookup after five failures for 15 minutes',()=>{
    expect(membershipLookupLock(4,1000)).toEqual({locked:false,lockedUntil:0});
    expect(membershipLookupLock(5,1000)).toEqual({locked:true,lockedUntil:901000});
  });
});
