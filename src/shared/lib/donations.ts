import type { Campaign, Donation } from '@/types';

export function applyDonationOutcome(donation: Donation, campaign: Campaign | undefined, outcome: Donation['status']) {
  if (donation.status === 'success' || donation.status === 'failed' || donation.status === 'cancelled' || donation.status === 'expired') {
    return false;
  }
  donation.status = outcome;
  if (outcome === 'success' && campaign) campaign.raisedAmount += donation.amount;
  return true;
}
