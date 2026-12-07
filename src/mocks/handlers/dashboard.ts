import { http, HttpResponse } from 'msw';
import type {
  AttentionItem,
  DashboardFundBreakdown,
  FundSeriesPoint,
  PendingApproval,
} from '@/types/api';
import { db, personInScope, scopeLabel, scopedCampaigns, scopedInstitutions } from '../db';
import { getAuthUser, maybeFail, simulateLatency, unauthorized } from '../request';

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export const dashboardHandlers = [
  http.get('/api/dashboard/summary', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const zoneFilter =
      user.role === 'SUPER_ADMIN' && url.searchParams.get('zoneId') !== 'all'
        ? url.searchParams.get('zoneId')
        : null;

    const institutions = scopedInstitutions(user, zoneFilter);
    const campaigns = scopedCampaigns(user, zoneFilter);
    const campaignIds = new Set(campaigns.map((campaign) => campaign.id));
    const campaignById = new Map(campaigns.map((campaign) => [campaign.id, campaign]));
    const masjids = institutions.filter((institution) => institution.type === 'masjid');
    const donations = db.donations.filter(
      (donation) => campaignIds.has(donation.campaignId) && donation.status === 'success',
    );

    const now = new Date();
    const currentKey = monthKey(now);
    const fundsThisMonth: DashboardFundBreakdown = {
      zakat: 0,
      sadaqah: 0,
      waqf: 0,
      emergency: 0,
    };
    donations.forEach((donation) => {
      if (monthKey(new Date(donation.createdAt)) !== currentKey) return;
      const campaign = campaignById.get(donation.campaignId);
      if (campaign) fundsThisMonth[campaign.fundType] += donation.amount;
    });

    const fundsOverTime: FundSeriesPoint[] = Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const key = monthKey(monthDate);
      const point: FundSeriesPoint = {
        month: key,
        labelAm: new Intl.DateTimeFormat('am-ET', { month: 'short' }).format(monthDate),
        labelEn: new Intl.DateTimeFormat('en-GB', { month: 'short' }).format(monthDate),
        zakat: 0,
        sadaqah: 0,
        waqf: 0,
        emergency: 0,
      };
      donations
        .filter((donation) => monthKey(new Date(donation.createdAt)) === key)
        .forEach((donation) => {
          const campaign = campaignById.get(donation.campaignId);
          if (campaign) point[campaign.fundType] += donation.amount;
        });
      return point;
    });

    const masjidCounts = new Map<string, number>();
    masjids.forEach((masjid) => {
      masjidCounts.set(masjid.zoneId, (masjidCounts.get(masjid.zoneId) ?? 0) + 1);
    });
    const masjidsByZone = Array.from(masjidCounts.entries())
      .map(([zoneId, count]) => {
        const zone = db.zones.find((item) => item.id === zoneId);
        return {
          zoneId,
          nameAm: zone?.nameAm ?? zoneId,
          nameEn: zone?.nameEn ?? zoneId,
          count,
        };
      })
      .sort((a, b) => b.count - a.count);

    const pendingInstitutions = institutions.filter(
      (institution) => institution.approvalStatus === 'pending',
    );
    const pendingCampaigns = campaigns.filter(
      (campaign) => campaign.status === 'pending_approval',
    );
    const pendingZakat = campaigns.filter(
      (campaign) => campaign.zakatEligible === 'pending_review',
    );
    const pendingApprovalsList: PendingApproval[] = [
      ...pendingInstitutions.map((institution) => ({
        id: institution.id,
        entityType: 'institution' as const,
        title: institution.nameAm,
        submittedAt: institution.updatedAt,
        href: '/workflow/approvals',
      })),
      ...pendingCampaigns.map((campaign) => ({
        id: campaign.id,
        entityType: 'campaign' as const,
        title: campaign.titleAm,
        submittedAt: campaign.startDate,
        href: '/workflow/approvals',
      })),
      ...pendingZakat
        .filter((campaign) => campaign.status !== 'pending_approval')
        .map((campaign) => ({
          id: campaign.id,
          entityType: 'zakat' as const,
          title: campaign.titleAm,
          submittedAt: campaign.startDate,
          href: '/workflow/approvals',
        })),
    ].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

    const upcomingEventsList = db.events
      .filter(
        (event) => event.status === 'published' && new Date(event.startDateTime) > now,
      )
      .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime))
      .slice(0, 5);

    const recentDonations = db.donations
      .filter((donation) => campaignIds.has(donation.campaignId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map((donation) => {
        const campaign = campaignById.get(donation.campaignId);
        return {
          ...donation,
          donorPhone: undefined,
          campaignTitle: campaign?.titleAm ?? '—',
          fundType: campaign?.fundType ?? 'sadaqah',
        };
      });

    const needsAttention: AttentionItem[] = [];
    institutions
      .filter((institution) => institution.type === 'masjid' && !institution.areaSqm)
      .slice(0, 2)
      .forEach((institution) =>
        needsAttention.push({
          id: `area-${institution.id}`,
          kind: 'missing_area',
          title: institution.nameAm,
          href: '/registry/masjids',
        }),
      );

    const nameCounts = new Map<string, number>();
    institutions.forEach((institution) => {
      nameCounts.set(institution.nameAm, (nameCounts.get(institution.nameAm) ?? 0) + 1);
    });
    const duplicate = institutions.find((institution) => (nameCounts.get(institution.nameAm) ?? 0) > 1);
    if (duplicate) {
      needsAttention.push({
        id: `duplicate-${duplicate.id}`,
        kind: 'duplicate_name',
        title: duplicate.nameAm,
        href: '/registry/masjids',
      });
    }

    masjids
      .filter((masjid) => masjid.landStatus === 'no_map')
      .slice(0, 2)
      .forEach((masjid) =>
        needsAttention.push({
          id: `map-${masjid.id}`,
          kind: 'missing_map',
          title: masjid.nameAm,
          href: '/registry/masjids?landStatus=no_map',
        }),
      );

    const missingPhonePerson = db.people.find(
      (person) => !person.phone && personInScope(user, person.id),
    );
    if (missingPhonePerson) {
      needsAttention.push({
        id: `phone-${missingPhonePerson.id}`,
        kind: 'missing_phone',
        title: missingPhonePerson.fullName,
        href: '/people/all',
      });
    }

    const overdueCampaign = campaigns.find(
      (campaign) => campaign.status === 'active' && new Date(campaign.endDate) < now,
    );
    if (overdueCampaign) {
      needsAttention.push({
        id: `overdue-${overdueCampaign.id}`,
        kind: 'campaign_overdue',
        title: overdueCampaign.titleAm,
        href: '/fundraising/campaigns',
      });
    }

    return HttpResponse.json({
      totalMasjids: masjids.length,
      masjidsWithoutMap: masjids.filter(
        (masjid) => masjid.landStatus === 'no_map' || !masjid.areaSqm,
      ).length,
      activeCampaigns: campaigns.filter((campaign) => campaign.status === 'active').length,
      fundsThisMonth,
      pendingApprovals:
        pendingInstitutions.length + pendingCampaigns.length + pendingZakat.length,
      upcomingEvents: upcomingEventsList.length,
      fundsOverTime,
      masjidsByZone,
      recentDonations,
      pendingApprovalsList: pendingApprovalsList.slice(0, 5),
      upcomingEventsList,
      needsAttention: needsAttention.slice(0, 6),
      scope: scopeLabel(user),
    });
  }),
];

