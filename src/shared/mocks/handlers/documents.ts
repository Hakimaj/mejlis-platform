import { http, HttpResponse } from 'msw';
import type { DocumentUploadInput } from '@/types/api';
import { hasPermission } from '@/lib/permissions';
import { appendAudit, db, isInstitutionInScope } from '../db';
import {
  badRequest,
  forbidden,
  getAuthUser,
  notFound,
  simulateLatency,
  unauthorized,
} from '../request';

export const documentHandlers = [
  http.post('/api/institutions/:id/documents', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'institution.edit')) return forbidden();
    await simulateLatency();

    const institution = db.institutions.find((i) => i.id === params.id);
    if (!institution) return notFound();
    if (!isInstitutionInScope(user, institution.id)) return forbidden();

    const body = (await request.json()) as DocumentUploadInput;
    if (!body.fileName?.trim()) return badRequest('MISSING_FILE');

    const created = {
      id: `doc-${Date.now()}`,
      institutionId: institution.id,
      kind: body.kind,
      fileName: body.fileName.trim(),
      url: body.url || `/mock/documents/${institution.id}-${Date.now()}`,
      uploadedAt: new Date().toISOString(),
      uploadedBy: user.id,
      verified: Boolean(body.verified) && hasPermission(user.role, 'institution.approve'),
    };
    db.documents.unshift(created);
    appendAudit({
      userId: user.id,
      action: 'document.upload',
      entityType: 'institution',
      entityId: institution.id,
      after: { fileName: created.fileName, kind: created.kind },
    });
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch('/api/documents/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'institution.approve')) return forbidden();
    await simulateLatency();
    const doc = db.documents.find((d) => d.id === params.id);
    if (!doc) return notFound();
    const body = (await request.json()) as { verified?: boolean };
    doc.verified = Boolean(body.verified);
    return HttpResponse.json(doc);
  }),

  http.delete('/api/documents/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    if (!hasPermission(user.role, 'institution.edit')) return forbidden();
    await simulateLatency();
    const idx = db.documents.findIndex((d) => d.id === params.id);
    if (idx === -1) return notFound();
    if (!isInstitutionInScope(user, db.documents[idx].institutionId)) return forbidden();
    db.documents.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
