import { http, HttpResponse } from 'msw';
import type { ZakatCategory } from '@/types';
import type { ApprovalKind, ApprovalQueueItem } from '@/types/api';
import { hasPermission } from '@/lib/permissions';
import { appendAudit, db, scopedCampaigns, scopedInstitutions } from '../db';
import {
  badRequest,
  forbidden,
  getAuthUser,
  maybeFail,
  notFound,
  simulateLatency,
  unauthorized,
} from '../request';

export const approvalHandlers = [
  http.get('/api/approvals', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const kindFilter = url.searchParams.get('kind') as ApprovalKind | 'all' | null;

    const items: ApprovalQueueItem[] = [];

    scopedInstitutions(user)
      .filter((i) => i.approvalStatus === 'pending')
      .forEach((inst) => {
        const key = `institution:${inst.id}`;
        items.push({
          id: inst.id,
          kind: 'institution',
          title: inst.nameAm,
          subtitle: db.zones.find((z) => z.id === inst.zoneId)?.nameAm ?? inst.zoneId,
          submittedBy: db.users.find((u) => u.id === inst.createdBy)?.name ?? 'Admin',
          submittedAt: inst.updatedAt,
          status: inst.approvalStatus,
          zoneId: inst.zoneId,
          after: { nameAm: inst.nameAm, areaSqm: inst.areaSqm, landStatus: inst.landStatus },
          attachments: db.documents
            .filter((d) => d.institutionId === inst.id)
            .map((d) => ({ fileName: d.fileName, url: d.url })),
          comments: db.approvalComments.get(key) ?? [],
        });
      });

    scopedCampaigns(user)
      .filter((c) => c.status === 'pending_approval')
      .forEach((camp) => {
        const key = `campaign:${camp.id}`;
        items.push({
          id: camp.id,
          kind: 'campaign',
          title: camp.titleAm,
          subtitle: `${camp.fundType.toUpperCase()} · ETB ${camp.goalAmount.toLocaleString()}`,
          submittedBy: 'Campaign Manager',
          submittedAt: camp.startDate,
          status: camp.status,
          zoneId: camp.zoneId,
          after: { titleAm: camp.titleAm, goalAmount: camp.goalAmount, fundType: camp.fundType },
          attachments: camp.documents?.map((d) => ({ fileName: d.fileName, url: d.url })),
          comments: db.approvalComments.get(key) ?? [],
          campaign: camp,
        });
      });

    db.announcements
      .filter(
        (announcement) =>
          announcement.status === 'pending_approval' &&
          (user.role === 'SUPER_ADMIN' ||
            (user.role === 'ZONE_ADMIN' && announcement.zoneId === user.zoneId)),
      )
      .forEach((announcement) => {
        const key = `announcement:${announcement.id}`;
        items.push({
          id: announcement.id,
          kind: 'announcement',
          title: announcement.titleAm,
          subtitle: `${announcement.scopeLevel} · ${announcement.category}`,
          submittedBy: db.users.find((u) => u.id === announcement.createdBy)?.name ?? 'Admin',
          submittedAt: announcement.updatedAt,
          status: announcement.status,
          zoneId: announcement.zoneId,
          after: {
            titleAm: announcement.titleAm,
            scopeLevel: announcement.scopeLevel,
            publishAt: announcement.publishAt,
          },
          attachments: announcement.attachments.map(({ name, url }) => ({ fileName: name, url })),
          comments: db.approvalComments.get(key) ?? [],
          announcement,
        });
      });

    scopedCampaigns(user)
      .filter((c) => c.zakatEligible === 'pending_review')
      .forEach((camp) => {
        const key = `zakat:${camp.id}`;
        items.push({
          id: camp.id,
          kind: 'zakat',
          title: camp.titleAm,
          subtitle: camp.beneficiaryDescription ?? camp.description,
          submittedBy: 'Campaign Manager',
          submittedAt: camp.startDate,
          status: camp.zakatEligible,
          zoneId: camp.zoneId,
          attachments: camp.documents?.map((d) => ({ fileName: d.fileName, url: d.url })),
          comments: db.approvalComments.get(key) ?? [],
          campaign: camp,
        });
      });

    db.expenses
      .filter((e) => e.approvalStatus === 'pending')
      .forEach((exp) => {
        const key = `expense:${exp.id}`;
        const camp = db.campaigns.find((c) => c.id === exp.campaignId);
        items.push({
          id: exp.id,
          kind: 'expense',
          title: `${camp?.titleAm ?? exp.campaignId} — ETB ${exp.amount.toLocaleString()}`,
          subtitle: exp.description,
          submittedBy: 'Finance / Masjid Admin',
          submittedAt: exp.date,
          status: 'pending',
          after: { category: exp.category, amount: exp.amount, description: exp.description },
          attachments: exp.receiptUrl ? [{ fileName: 'receipt', url: exp.receiptUrl }] : [],
          comments: db.approvalComments.get(key) ?? [],
        });
      });

    if (user.role === 'SUPER_ADMIN') {
      db.roleRequests
        .filter((r) => r.status === 'pending')
        .forEach((req) => {
          const key = `role_request:${req.id}`;
          items.push({
            id: req.id,
            kind: 'role_request',
            title: req.userName,
            subtitle: req.requestedRole,
            submittedBy: req.userName,
            submittedAt: req.submittedAt,
            status: req.status,
            zoneId: req.zoneId,
            after: { requestedRole: req.requestedRole },
            comments: db.approvalComments.get(key) ?? [],
          });
        });
    }

    const filtered =
      kindFilter && kindFilter !== 'all' ? items.filter((i) => i.kind === kindFilter) : items;

    return HttpResponse.json({
      items: filtered,
      counts: {
        all: items.length,
        institution: items.filter((i) => i.kind === 'institution').length,
        campaign: items.filter((i) => i.kind === 'campaign').length,
        zakat: items.filter((i) => i.kind === 'zakat').length,
        expense: items.filter((i) => i.kind === 'expense').length,
        role_request: items.filter((i) => i.kind === 'role_request').length,
        announcement: items.filter((i) => i.kind === 'announcement').length,
      },
    });
  }),

  http.post('/api/approvals/:kind/:id/decision', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();

    const kind = params.kind as ApprovalKind;
    const id = String(params.id);
    const body = (await request.json()) as {
      action: 'approve' | 'request_changes' | 'reject' | 'comment';
      comment?: string;
    };

    if ((body.action === 'request_changes' || body.action === 'reject') && !body.comment?.trim()) {
      return badRequest('COMMENT_REQUIRED');
    }

    if (kind === 'institution') {
      const canZone = user.role === 'ZONE_ADMIN' || user.role === 'SUPER_ADMIN';
      if (!canZone) return forbidden();
      const inst = db.institutions.find((i) => i.id === id);
      if (!inst) return notFound();
      if (user.role === 'ZONE_ADMIN' && inst.zoneId !== user.zoneId) return forbidden();
      if (body.action === 'approve') inst.approvalStatus = 'approved';
      else if (body.action === 'reject') inst.approvalStatus = 'rejected';
      else if (body.action === 'request_changes') inst.approvalStatus = 'draft';
    } else if (kind === 'campaign') {
      if (user.role !== 'SUPER_ADMIN' && !hasPermission(user.role, 'institution.approve')) {
        return forbidden();
      }
      const camp = db.campaigns.find((c) => c.id === id);
      if (!camp) return notFound();
      if (body.action === 'approve') camp.status = 'active';
      else if (body.action === 'reject') camp.status = 'rejected';
      else if (body.action === 'request_changes') camp.status = 'draft';
    } else if (kind === 'expense') {
      if (user.role !== 'FINANCE_OFFICER' && user.role !== 'SUPER_ADMIN') return forbidden();
      const exp = db.expenses.find((e) => e.id === id);
      if (!exp) return notFound();
      if (body.action === 'approve') {
        exp.approvalStatus = 'approved';
        exp.approvedBy = user.id;
      } else if (body.action === 'reject') {
        exp.approvalStatus = 'rejected';
      }
    } else if (kind === 'announcement') {
      if (user.role !== 'SUPER_ADMIN' && user.role !== 'ZONE_ADMIN') return forbidden();
      const announcement = db.announcements.find((item) => item.id === id);
      if (!announcement) return notFound();
      if (user.role === 'ZONE_ADMIN' && announcement.zoneId !== user.zoneId) return forbidden();
      if (body.action === 'approve') {
        announcement.approvedBy = user.id;
        announcement.status =
          new Date(announcement.publishAt) > new Date() ? 'scheduled' : 'published';
      } else if (body.action === 'reject') {
        announcement.status = 'rejected';
      } else if (body.action === 'request_changes') {
        announcement.status = 'draft';
      }
      announcement.updatedAt = new Date().toISOString();
    } else if (kind === 'role_request') {
      if (user.role !== 'SUPER_ADMIN') return forbidden();
      const req = db.roleRequests.find((r) => r.id === id);
      if (!req) return notFound();
      req.status = body.action === 'approve' ? 'approved' : 'rejected';
    }

    const key = `${kind}:${id}`;
    const list = db.approvalComments.get(key) ?? [];
    list.push({
      id: `cmt-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      text: body.comment?.trim() || body.action,
      action: body.action,
      createdAt: new Date().toISOString(),
    });
    db.approvalComments.set(key, list);

    db.customNotifications.unshift({
      id: `ntf-app-${Date.now()}`,
      messageKey: 'notifications.approvalUpdated',
      params: { kind, action: body.action },
      href: '/workflow/approvals',
      tone: body.action === 'approve' ? 'success' : 'warning',
      createdAt: new Date().toISOString(),
      read: false,
    });

    appendAudit({
      userId: user.id,
      action: `approval.${kind}.${body.action}`,
      entityType: kind,
      entityId: id,
      after: { comment: body.comment },
    });

    return HttpResponse.json({ ok: true });
  }),

  http.post('/api/approvals/zakat/:id/review', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'campaign.approve_zakat')) return forbidden();
    await simulateLatency();

    const camp = db.campaigns.find((c) => c.id === params.id);
    if (!camp) return notFound();
    const body = (await request.json()) as {
      decision: 'approved' | 'rejected';
      zakatCategory: ZakatCategory;
      checklist: Record<string, boolean>;
      note: string;
    };
    if (!body.note?.trim()) return badRequest('RATIONALE_REQUIRED');

    camp.zakatEligible = body.decision;
    camp.zakatCategory = body.zakatCategory;
    camp.zakatChecklist = body.checklist;
    camp.zakatReviewNote = body.note.trim();

    appendAudit({
      userId: user.id,
      action: `campaign.zakat_${body.decision}`,
      entityType: 'campaign',
      entityId: camp.id,
      after: { zakatCategory: body.zakatCategory, note: body.note },
    });
    return HttpResponse.json(camp);
  }),
];
