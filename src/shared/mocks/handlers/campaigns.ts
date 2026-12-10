import { http, HttpResponse } from 'msw';
import type { Campaign, CampaignStatus, Gateway } from '@/types';
import type { CampaignDetail, CampaignInput, CampaignListItem } from '@/types/api';
import { amharicIncludes } from '@/lib/amharic';
import { hasPermission } from '@/lib/permissions';
import { appendAudit, db, scopedCampaigns } from '../db';
import {
  badRequest,
  forbidden,
  getAuthUser,
  maybeFail,
  notFound,
  simulateLatency,
  unauthorized,
} from '../request';

function enrichCampaign(c: Campaign): CampaignListItem {
  const zone = c.zoneId ? db.zones.find((z) => z.id === c.zoneId) : undefined;
  const inst = c.institutionId
    ? db.institutions.find((i) => i.id === c.institutionId)
    : undefined;
  const donorCount = db.donations.filter(
    (d) => d.campaignId === c.id && d.status === 'success',
  ).length;
  return {
    ...c,
    zoneNameAm: zone?.nameAm,
    institutionNameAm: inst?.nameAm,
    donorCount,
  };
}

export const campaignHandlers = [
  http.get('/api/campaigns', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const q = (url.searchParams.get('q') ?? '').trim();
    const category = url.searchParams.get('category');
    const fundType = url.searchParams.get('fundType');
    const status = url.searchParams.get('status');
    const zakatEligible = url.searchParams.get('zakatEligible');
    const zoneId = user.role === 'SUPER_ADMIN' ? url.searchParams.get('zoneId') : null;
    const institutionId = url.searchParams.get('institutionId');
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');
    const sortBy = url.searchParams.get('sortBy') ?? 'newest';
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 12), 5), 100);

    let items = scopedCampaigns(user, zoneId);
    if (q) {
      items = items.filter(
        (c) => amharicIncludes(c.titleAm, q) || amharicIncludes(c.titleEn, q),
      );
    }
    if (category) items = items.filter((c) => c.category === category);
    if (fundType) items = items.filter((c) => c.fundType === fundType);
    if (status) items = items.filter((c) => c.status === status);
    if (zakatEligible) items = items.filter((c) => c.zakatEligible === zakatEligible);
    if (institutionId) items = items.filter((c) => c.institutionId === institutionId);
    if (dateFrom) items = items.filter((c) => c.startDate >= dateFrom);
    if (dateTo) items = items.filter((c) => c.endDate <= dateTo);

    items = [...items].sort((a, b) => {
      if (sortBy === 'closest_goal') {
        const ra = a.goalAmount > 0 ? a.raisedAmount / a.goalAmount : 0;
        const rb = b.goalAmount > 0 ? b.raisedAmount / b.goalAmount : 0;
        return rb - ra;
      }
      if (sortBy === 'ending_soon') return a.endDate.localeCompare(b.endDate);
      return b.startDate.localeCompare(a.startDate);
    });

    const total = items.length;
    const start = (page - 1) * pageSize;
    return HttpResponse.json({
      items: items.slice(start, start + pageSize).map(enrichCampaign),
      total,
      page,
      pageSize,
    });
  }),

  http.get('/api/campaigns/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const campaign = scopedCampaigns(user).find((c) => c.id === params.id);
    if (!campaign) return notFound();

    const canViewContact = hasPermission(user.role, 'person.view_contact');
    const donations = db.donations
      .filter((d) => d.campaignId === campaign.id)
      .map((d) => (canViewContact ? d : { ...d, donorPhone: undefined }));
    const successDonations = donations.filter((d) => d.status === 'success');
    const donorCount = successDonations.length;
    const averageGift =
      donorCount > 0
        ? successDonations.reduce((s, d) => s + d.amount, 0) / donorCount
        : 0;

    const gatewayMap = new Map<Gateway, { amount: number; count: number }>();
    successDonations.forEach((d) => {
      const curr = gatewayMap.get(d.gateway) ?? { amount: 0, count: 0 };
      curr.amount += d.amount;
      curr.count += 1;
      gatewayMap.set(d.gateway, curr);
    });

    const detail: CampaignDetail = {
      campaign,
      zoneNameAm: db.zones.find((z) => z.id === campaign.zoneId)?.nameAm,
      institutionNameAm: db.institutions.find((i) => i.id === campaign.institutionId)?.nameAm,
      donorCount,
      averageGift,
      gatewaySplit: Array.from(gatewayMap.entries()).map(([gateway, v]) => ({
        gateway,
        ...v,
      })),
      donations,
      expenses: db.expenses.filter((e) => e.campaignId === campaign.id),
      auditLogs: db.auditLogs.filter(
        (a) => a.entityType === 'campaign' && a.entityId === campaign.id,
      ),
    };
    return HttpResponse.json(detail);
  }),

  http.post('/api/campaigns', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'campaign.create')) return forbidden();
    await simulateLatency();

    const body = (await request.json()) as CampaignInput;
    if (!body.titleAm?.trim()) return badRequest('MISSING_TITLE');

    const created: Campaign = {
      ...body,
      id: `camp-${Date.now()}`,
      titleAm: body.titleAm.trim(),
      raisedAmount: 0,
      zoneId: user.role === 'ZONE_ADMIN' ? user.zoneId : body.zoneId,
      institutionId: user.role === 'MASJID_ADMIN' ? user.institutionId : body.institutionId,
      status: body.status ?? 'draft',
      zakatEligible:
        body.fundType === 'zakat' ? 'pending_review' : body.zakatEligible ?? 'not_applicable',
      updates: [],
    };
    db.campaigns.unshift(created);
    appendAudit({
      userId: user.id,
      action: 'campaign.create',
      entityType: 'campaign',
      entityId: created.id,
      after: { titleAm: created.titleAm, status: created.status, fundType: created.fundType },
    });
    return HttpResponse.json(enrichCampaign(created), { status: 201 });
  }),

  http.patch('/api/campaigns/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'campaign.create')) return forbidden();
    await simulateLatency();
    const campaign = scopedCampaigns(user).find((c) => c.id === params.id);
    if (!campaign) return notFound();
    const body = (await request.json()) as Partial<CampaignInput>;
    const before = { status: campaign.status, goalAmount: campaign.goalAmount };
    Object.assign(campaign, body);
    if (campaign.fundType === 'zakat' && campaign.zakatEligible === 'not_applicable') {
      campaign.zakatEligible = 'pending_review';
    }
    appendAudit({
      userId: user.id,
      action: 'campaign.update',
      entityType: 'campaign',
      entityId: campaign.id,
      before,
      after: { status: campaign.status, goalAmount: campaign.goalAmount },
    });
    return HttpResponse.json(enrichCampaign(campaign));
  }),

  http.post('/api/campaigns/:id/transition', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const campaign = scopedCampaigns(user).find((c) => c.id === params.id);
    if (!campaign) return notFound();
    const body = (await request.json()) as { status: CampaignStatus };
    const next = body.status;

    if (
      (next === 'active' || next === 'rejected') &&
      !hasPermission(user.role, 'institution.approve') &&
      user.role !== 'SUPER_ADMIN'
    ) {
      return forbidden();
    }
    if (next === 'active' && campaign.fundType === 'zakat' && campaign.zakatEligible !== 'approved') {
      return badRequest('ZAKAT_APPROVAL_REQUIRED');
    }

    const before = { status: campaign.status };
    campaign.status = next;
    appendAudit({
      userId: user.id,
      action: `campaign.${next}`,
      entityType: 'campaign',
      entityId: campaign.id,
      before,
      after: { status: next },
    });
    return HttpResponse.json(enrichCampaign(campaign));
  }),

  http.post('/api/campaigns/:id/updates', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'campaign.create')) return forbidden();
    await simulateLatency();
    const campaign = scopedCampaigns(user).find((c) => c.id === params.id);
    if (!campaign) return notFound();
    const body = (await request.json()) as { title: string; content: string; imageUrl?: string };
    const update = {
      id: `upd-${Date.now()}`,
      title: body.title,
      content: body.content,
      imageUrl: body.imageUrl,
      createdAt: new Date().toISOString(),
    };
    campaign.updates = [update, ...(campaign.updates ?? [])];
    return HttpResponse.json(update, { status: 201 });
  }),
];
