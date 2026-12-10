import { http, HttpResponse } from 'msw';
import type { Donation } from '@/types';
import type {
  DashboardFundBreakdown,
  DonationListItem,
  OfflineDonationInput,
  ReconciliationRow,
} from '@/types/api';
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

export const donationHandlers = [
  http.get('/api/donations', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const q = (url.searchParams.get('q') ?? '').trim();
    const campaignId = url.searchParams.get('campaignId');
    const fundType = url.searchParams.get('fundType');
    const gateway = url.searchParams.get('gateway');
    const status = url.searchParams.get('status');
    const source = url.searchParams.get('source');
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');
    const amountMin = Number(url.searchParams.get('amountMin') ?? 0) || undefined;
    const amountMax = Number(url.searchParams.get('amountMax') ?? 0) || undefined;
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 10), 5), 100);

    const campaigns = scopedCampaigns(user);
    const campaignMap = new Map(campaigns.map((c) => [c.id, c]));
    const canViewContact = hasPermission(user.role, 'person.view_contact');

    let items: DonationListItem[] = db.donations
      .filter((d) => campaignMap.has(d.campaignId))
      .map((d) => {
        const camp = campaignMap.get(d.campaignId)!;
        return {
          ...d,
          donorPhone: canViewContact ? d.donorPhone : undefined,
          campaignTitleAm: camp.titleAm,
          fundType: camp.fundType,
        };
      });

    if (q) {
      items = items.filter(
        (d) =>
          amharicIncludes(d.donorName, q) ||
          amharicIncludes(d.campaignTitleAm, q) ||
          d.txRef.toLowerCase().includes(q.toLowerCase()),
      );
    }
    if (campaignId) items = items.filter((d) => d.campaignId === campaignId);
    if (fundType) items = items.filter((d) => d.fundType === fundType);
    if (gateway) items = items.filter((d) => d.gateway === gateway);
    if (status) items = items.filter((d) => d.status === status);
    if (source) items = items.filter((d) => (d.source ?? 'offline') === source);
    if (dateFrom) items = items.filter((d) => d.createdAt.slice(0, 10) >= dateFrom);
    if (dateTo) items = items.filter((d) => d.createdAt.slice(0, 10) <= dateTo);
    if (amountMin) items = items.filter((d) => d.amount >= amountMin);
    if (amountMax) items = items.filter((d) => d.amount <= amountMax);

    const totalsByFund: DashboardFundBreakdown = {
      zakat: 0,
      sadaqah: 0,
      waqf: 0,
      emergency: 0,
      membership: 0,
    };
    items
      .filter((d) => d.status === 'success')
      .forEach((d) => {
        totalsByFund[d.fundType] += d.amount;
      });

    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const total = items.length;
    const start = (page - 1) * pageSize;
    return HttpResponse.json({
      items: items.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      totalsByFund,
    });
  }),

  http.post('/api/donations/offline', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (user.role !== 'FINANCE_OFFICER' && user.role !== 'SUPER_ADMIN') return forbidden();
    await simulateLatency();

    const body = (await request.json()) as OfflineDonationInput;
    if (!body.campaignId || !body.amount || body.amount <= 0) return badRequest('INVALID_DONATION');
    const campaign = db.campaigns.find((c) => c.id === body.campaignId);
    if (!campaign) return notFound();

    const now = new Date().toISOString();
    const created: Donation = {
      id: `don-${Date.now()}`,
      campaignId: body.campaignId,
      amount: body.amount,
      currency: 'ETB',
      gateway: body.gateway,
      txRef: body.receiptNumber || `OFF-${Date.now()}`,
      receiptNumber: body.receiptNumber,
      depositSlipUrl: body.depositSlipUrl,
      status: 'success',
      donorName: body.isAnonymous ? undefined : body.donorName,
      donorPhone: body.isAnonymous ? undefined : body.donorPhone,
      isAnonymous: body.isAnonymous,
      createdAt: now,
      timeline: [
        { step: 'created', at: now },
        { step: 'verified', at: now },
      ],
    };
    db.donations.unshift(created);
    campaign.raisedAmount += created.amount;
    appendAudit({
      userId: user.id,
      action: 'donation.offline_record',
      entityType: 'donation',
      entityId: created.id,
      after: { amount: created.amount, campaignId: created.campaignId, gateway: created.gateway },
    });
    return HttpResponse.json(created, { status: 201 });
  }),

  http.post('/api/donations/:id/reverify', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const donation = db.donations.find((d) => d.id === params.id);
    if (!donation) return notFound();
    const wasSuccess = donation.status === 'success';
    donation.status = 'success';
    const now = new Date().toISOString();
    donation.timeline = [
      ...(donation.timeline ?? [{ step: 'created', at: donation.createdAt }]),
      { step: 'verified', at: now },
    ];
    if (!wasSuccess) {
      const camp = db.campaigns.find((c) => c.id === donation.campaignId);
      if (camp) camp.raisedAmount += donation.amount;
    }
    return HttpResponse.json(donation);
  }),

  http.post('/api/donations/:id/resend-receipt', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const donation = db.donations.find((d) => d.id === params.id);
    if (!donation) return notFound();
    return HttpResponse.json({ sent: true });
  }),

  http.post('/api/donations/reconcile', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const body = (await request.json()) as {
      rows: Array<{ txRef: string; amount: number }>;
    };
    const results: ReconciliationRow[] = body.rows.map((r) => {
      const match = db.donations.find(
        (d) => d.txRef.toLowerCase() === r.txRef.trim().toLowerCase(),
      );
      if (!match) {
        return { txRef: r.txRef, csvAmount: r.amount, status: 'missing_in_system' };
      }
      const camp = db.campaigns.find((c) => c.id === match.campaignId);
      return {
        txRef: r.txRef,
        csvAmount: r.amount,
        donationAmount: match.amount,
        donationId: match.id,
        campaignTitleAm: camp?.titleAm,
        status: Math.abs(match.amount - r.amount) < 0.01 ? 'matched' : 'amount_mismatch',
      };
    });
    return HttpResponse.json(results);
  }),
];
