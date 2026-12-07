import { http, HttpResponse } from 'msw';
import type { Expense } from '@/types';
import type { CampaignFundsOverview, ExpenseInput, ExpenseListItem } from '@/types/api';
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

export const EXPENSE_APPROVAL_THRESHOLD = 10000;

export const expenseHandlers = [
  http.get('/api/expenses', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const campaignId = url.searchParams.get('campaignId');
    const category = url.searchParams.get('category');
    const approvalStatus = url.searchParams.get('approvalStatus');
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 10), 5), 100);

    const campaigns = scopedCampaigns(user);
    const campMap = new Map(campaigns.map((c) => [c.id, c]));

    let items: ExpenseListItem[] = db.expenses
      .filter((e) => campMap.has(e.campaignId))
      .map((e) => {
        const camp = campMap.get(e.campaignId)!;
        return {
          ...e,
          approvalStatus: e.approvalStatus ?? (e.approvedBy ? 'approved' : 'pending'),
          campaignTitleAm: camp.titleAm,
          fundType: camp.fundType,
        };
      });

    if (campaignId) items = items.filter((e) => e.campaignId === campaignId);
    if (category) items = items.filter((e) => e.category === category);
    if (approvalStatus) items = items.filter((e) => e.approvalStatus === approvalStatus);

    items.sort((a, b) => b.date.localeCompare(a.date));

    const overviews: CampaignFundsOverview[] = campaigns.map((camp) => {
      const spent = db.expenses
        .filter((e) => e.campaignId === camp.id && e.approvalStatus !== 'rejected')
        .reduce((s, e) => s + e.amount, 0);
      return {
        campaignId: camp.id,
        titleAm: camp.titleAm,
        fundType: camp.fundType,
        raised: camp.raisedAmount,
        spent,
        balance: Math.max(0, camp.raisedAmount - spent),
      };
    });

    const total = items.length;
    const start = (page - 1) * pageSize;
    return HttpResponse.json({
      items: items.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      overviews,
    });
  }),

  http.post('/api/expenses', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'expense.create')) return forbidden();
    await simulateLatency();

    const body = (await request.json()) as ExpenseInput;
    if (!body.campaignId || !body.amount || body.amount <= 0) return badRequest('INVALID_EXPENSE');
    if (body.amount > EXPENSE_APPROVAL_THRESHOLD && !body.receiptUrl) {
      return badRequest('RECEIPT_REQUIRED');
    }

    const needsApproval = body.amount > EXPENSE_APPROVAL_THRESHOLD;
    const created: Expense = {
      id: `exp-${Date.now()}`,
      campaignId: body.campaignId,
      amount: body.amount,
      description: body.description,
      category: body.category,
      date: body.date,
      receiptUrl: body.receiptUrl,
      approvalStatus: needsApproval ? 'pending' : 'approved',
      approvedBy: needsApproval ? undefined : user.id,
    };
    db.expenses.unshift(created);
    appendAudit({
      userId: user.id,
      action: 'expense.create',
      entityType: 'expense',
      entityId: created.id,
      after: { amount: created.amount, category: created.category, approvalStatus: created.approvalStatus },
    });
    return HttpResponse.json(created, { status: 201 });
  }),

  http.post('/api/expenses/publish-report', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (user.role !== 'FINANCE_OFFICER' && user.role !== 'SUPER_ADMIN') return forbidden();
    await simulateLatency();
    db.expenses.forEach((e) => {
      if (e.approvalStatus !== 'rejected') e.isReportPublished = true;
    });
    return HttpResponse.json({ published: db.expenses.length });
  }),

  http.delete('/api/expenses/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'expense.create')) return forbidden();
    await simulateLatency();
    const idx = db.expenses.findIndex((e) => e.id === params.id);
    if (idx === -1) return notFound();
    db.expenses.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
