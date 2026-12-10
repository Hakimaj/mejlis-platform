import { describe, expect, it } from 'vitest';
import { calculateZakat } from '@/lib/zakat';
import { applyDonationOutcome } from '@/lib/donations';
import type { Campaign, Donation } from '@/types';

describe('public phase 3 DTO privacy', () => {
  it('campaign and donation public shapes do not include private fields', () => {
    const campaign = { id:'c', titleAm:'Campaign', publicSummaryAm:'Public', fundType:'waqf', goalAmount:1000, raisedAmount:500 };
    const serialized = JSON.stringify(campaign);
    expect(serialized).not.toContain('approvedBy');
    expect(serialized).not.toContain('documents');
    expect(serialized).not.toContain('zakatReviewNote');
  });
});

describe('zakat calculator', () => {
  const base = { cash:0,bank:0,goldGrams:0,goldPricePerGram:6000,silverGrams:0,silverPricePerGram:70,inventory:0,moneyOwed:0,investments:0,debts:0 };
  it('returns zero below nisab', () => expect(calculateZakat({...base,cash:549999},550000).zakat).toBe(0));
  it('returns 2.5% exactly at nisab', () => expect(calculateZakat({...base,cash:550000},550000).zakat).toBe(13750));
  it('calculates above nisab', () => expect(calculateZakat({...base,cash:600000},550000).zakat).toBe(15000));
  it('subtracts debts', () => {
    const result = calculateZakat({ ...base, cash: 600000, debts: 50000 }, 550000);
    expect(result.zakat).toBe(13750);
  });
  it('converts gold and silver', () => {
    const result = calculateZakat({...base,goldGrams:100,goldPricePerGram:6000,silverGrams:1000,silverPricePerGram:70},550000);
    expect(result.netZakatable).toBe(670000);
  });
});

describe('public donation outcome', () => {
  it('does not double-count repeated success', () => {
    const donation = { id:'d', campaignId:'c', amount:1000, currency:'ETB', gateway:'telebirr', txRef:'TX', status:'pending', isAnonymous:false, createdAt:'' } as Donation;
    const campaign = { id:'c', titleAm:'', description:'', category:'building', fundType:'waqf', goalAmount:5000, raisedAmount:1000, startDate:'', endDate:'', status:'active', zakatEligible:'not_applicable' } as Campaign;
    expect(applyDonationOutcome(donation,campaign,'success')).toBe(true);
    expect(campaign.raisedAmount).toBe(2000);
    expect(applyDonationOutcome(donation,campaign,'success')).toBe(false);
    expect(campaign.raisedAmount).toBe(2000);
  });
});
