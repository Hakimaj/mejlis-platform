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
    const range = url.searchParams.get('range') ?? 'this_month';
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');

    const institutions = scopedInstitutions(user, zoneFilter);
    const campaigns = scopedCampaigns(user, zoneFilter);
    const campaignIds = new Set(campaigns.map((campaign) => campaign.id));
    const campaignById = new Map(campaigns.map((campaign) => [campaign.id, campaign]));
    const masjids = institutions.filter((institution) => institution.type === 'masjid');

    const now = new Date();
    const rangeDays = range === 'this_week' ? 7 : range === 'this_year' ? 365 : 30;
    const cutoff = dateFrom ? new Date(dateFrom) : new Date(now.getTime() - rangeDays * 86_400_000);
    const endCutoff = dateTo ? new Date(`${dateTo}T23:59:59`) : now;

    const donations = db.donations.filter(
      (donation) => campaignIds.has(donation.campaignId) && donation.status === 'success',
    );
    const rangedDonations = donations.filter((d) => {
      const dt = new Date(d.createdAt);
      return dt >= cutoff && dt <= endCutoff;
    });

    const currentKey = monthKey(now);
    const fundsThisMonth: DashboardFundBreakdown = {
      zakat: 0,
      sadaqah: 0,
      waqf: 0,
      emergency: 0,
      membership: 0,
    };
    rangedDonations.forEach((donation) => {
      if (range === 'this_month' && monthKey(new Date(donation.createdAt)) !== currentKey) return;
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
        membership: 0,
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
    const activeArrears = db.members
      .filter((member) => member.status === 'active')
      .filter((member) => user.role === 'SUPER_ADMIN' || (user.role === 'ZONE_ADMIN' && member.zoneId === user.zoneId) || (user.role === 'MASJID_ADMIN' && member.institutionId === user.institutionId))
      .filter((member) => !db.membershipPayments.some((payment) => payment.memberId === member.id && payment.status === 'success'))
      .length;
    if (activeArrears > 0) {
      needsAttention.push({
        id: 'membership-arrears',
        kind: 'membership_arrears',
        title: `${activeArrears}`,
        href: '/membership/members',
      });
    }
    const pendingAnnouncements = db.announcements.filter(
      (item) => item.status === 'pending_approval' &&
        (user.role === 'SUPER_ADMIN' || (user.role === 'ZONE_ADMIN' && item.zoneId === user.zoneId)),
    );
    const scheduledAnnouncements = db.announcements.filter(
      (item) => item.status === 'scheduled' &&
        (user.role === 'SUPER_ADMIN' || item.zoneId === user.zoneId),
    );
    if (pendingAnnouncements.length) {
      needsAttention.push({
        id: 'pending-announcements',
        kind: 'pending_announcement',
        title: `${pendingAnnouncements.length}`,
        href: '/workflow/approvals?kind=announcement',
      });
    }
    if (scheduledAnnouncements.length) {
      needsAttention.push({
        id: 'scheduled-announcements',
        kind: 'scheduled_announcement',
        title: `${scheduledAnnouncements.length}`,
        href: '/announcements?status=scheduled',
      });
    }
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
        href: `/fundraising/campaigns/${overdueCampaign.id}`,
      });
    }

    const lowProgressCamp = campaigns.find(
      (c) =>
        c.status === 'active' &&
        c.goalAmount > 0 &&
        c.raisedAmount / c.goalAmount < 0.5 &&
        new Date(c.endDate).getTime() - now.getTime() < 30 * 86_400_000,
    );
    if (lowProgressCamp) {
      needsAttention.push({
        id: `low-${lowProgressCamp.id}`,
        kind: 'campaign_low_progress',
        title: lowProgressCamp.titleAm,
        href: `/fundraising/campaigns/${lowProgressCamp.id}`,
      });
    }

    const pendingDonation = db.donations.find(
      (d) => campaignIds.has(d.campaignId) && d.status === 'pending',
    );
    if (pendingDonation) {
      needsAttention.push({
        id: `pend-don-${pendingDonation.id}`,
        kind: 'pending_verification',
        title: pendingDonation.txRef,
        href: '/fundraising/donations?status=pending',
      });
    }

    const endedTerm = db.positions.find(
      (pos) => pos.termEnd && new Date(pos.termEnd) < now && pos.isActive,
    );
    if (endedTerm) {
      const person = db.people.find((p) => p.id === endedTerm.personId);
      if (person) {
        needsAttention.push({
          id: `term-${endedTerm.id}`,
          kind: 'term_ended',
          title: person.fullName,
          href: `/people/${person.id}`,
        });
      }
    }

    const landCounts = new Map<string, number>();
    institutions.forEach((i) => landCounts.set(i.landStatus, (landCounts.get(i.landStatus) ?? 0) + 1));
    const institutionsByLandStatus = Array.from(landCounts.entries()).map(([status, count]) => ({
      status,
      count,
    }));

    const campStatusCounts = new Map<string, number>();
    campaigns.forEach((c) => campStatusCounts.set(c.status, (campStatusCounts.get(c.status) ?? 0) + 1));
    const campaignsByStatus = Array.from(campStatusCounts.entries()).map(([status, count]) => ({
      status,
      count,
    }));

    const compareZones =
      user.role === 'SUPER_ADMIN'
        ? db.zones.map((z) => ({
            zoneId: z.id,
            nameAm: z.nameAm,
            nameEn: z.nameEn,
            institutions: db.institutions.filter((i) => i.zoneId === z.id).length,
            raised: db.campaigns
              .filter((c) => c.zoneId === z.id)
              .reduce((s, c) => s + c.raisedAmount, 0),
          }))
        : undefined;

    return HttpResponse.json({
      totalMasjids: masjids.length,
      masjidsWithoutMap: masjids.filter(
        (masjid) => masjid.landStatus === 'no_map' || !masjid.areaSqm,
      ).length,
      activeCampaigns: campaigns.filter((campaign) => campaign.status === 'active').length,
      fundsThisMonth,
      pendingApprovals:
        pendingInstitutions.length + pendingCampaigns.length + pendingZakat.length,
      pendingAnnouncements: pendingAnnouncements.length,
      scheduledAnnouncements: scheduledAnnouncements.length,
      membershipCollected: db.membershipPayments
        .filter((payment) => payment.status === 'success')
        .reduce((sum, payment) => sum + payment.amount, 0),
      upcomingEvents: upcomingEventsList.length,
      fundsOverTime,
      masjidsByZone,
      institutionsByLandStatus,
      campaignsByStatus,
      compareZones,
      recentDonations,
      pendingApprovalsList: pendingApprovalsList.slice(0, 5),
      upcomingEventsList,
      needsAttention: needsAttention.slice(0, 8),
      scope: scopeLabel(user, zoneFilter),
    });
  }),
];
