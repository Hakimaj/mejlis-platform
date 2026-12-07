import { http, HttpResponse } from 'msw';
import type { InstitutionType } from '@/types';
import type { NotificationItem } from '@/types/api';
import { db, personInScope, scopedCampaigns, scopedInstitutions } from '../db';
import {
  getAuthUser,
  maybeFail,
  simulateLatency,
  unauthorized,
} from '../request';

const INSTITUTION_ROUTES: Record<InstitutionType, string> = {
  masjid: '/registry/masjids',
  madrasa: '/registry/madrasas',
  harima: '/registry/harimas',
  iddir: '/registry/iddirs',
  school: '/registry/schools',
  charity: '/registry/charities',
  income_property: '/registry/income-properties',
};

function typeLabel(type: InstitutionType, lang: string) {
  const labels: Record<InstitutionType, { am: string; en: string }> = {
    masjid: { am: 'መስጊድ', en: 'Masjid' },
    madrasa: { am: 'መድረሳ', en: 'Madrasa' },
    harima: { am: 'ሀሪማ', en: 'Harima' },
    iddir: { am: 'ኢድር', en: 'Iddir' },
    school: { am: 'እስላማዊ ትምህርት ቤት', en: 'Islamic school' },
    charity: { am: 'በጎ አድራጎት', en: 'Charity' },
    income_property: { am: 'ገቢ ንብረት', en: 'Income property' },
  };
  return labels[type][lang === 'en' ? 'en' : 'am'];
}

export const searchHandlers = [
  http.get('/api/search', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const url = new URL(request.url);
    const query = (url.searchParams.get('q') ?? '').trim();
    const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'am';
    if (query.length < 2) return HttpResponse.json({ query, results: [], total: 0 });
    const normalized = query.toLowerCase();

    const institutions = scopedInstitutions(user)
      .filter(
        (institution) =>
          institution.nameAm.toLowerCase().includes(normalized) ||
          institution.nameEn?.toLowerCase().includes(normalized),
      )
      .slice(0, 5)
      .map((institution) => ({
        id: institution.id,
        type: 'institution' as const,
        title:
          lang === 'en' && institution.nameEn ? institution.nameEn : institution.nameAm,
        subtitle: typeLabel(institution.type, lang),
        href: `${INSTITUTION_ROUTES[institution.type]}?highlight=${institution.id}`,
      }));

    const people = db.people
      .filter(
        (person) =>
          personInScope(user, person.id) && person.fullName.includes(query.trim()),
      )
      .slice(0, 5)
      .map((person) => ({
        id: person.id,
        type: 'person' as const,
        title: person.fullName,
        subtitle: lang === 'en' ? 'Person' : 'ሰው',
        href: `/people/all?highlight=${person.id}`,
      }));

    const campaigns = scopedCampaigns(user)
      .filter(
        (campaign) =>
          campaign.titleAm.toLowerCase().includes(normalized) ||
          campaign.titleEn?.toLowerCase().includes(normalized),
      )
      .slice(0, 5)
      .map((campaign) => ({
        id: campaign.id,
        type: 'campaign' as const,
        title:
          lang === 'en' && campaign.titleEn ? campaign.titleEn : campaign.titleAm,
        subtitle: lang === 'en' ? 'Campaign' : 'ዘመቻ',
        href: `/fundraising/campaigns?highlight=${campaign.id}`,
      }));

    const results = [...institutions, ...people, ...campaigns];
    return HttpResponse.json({ query, results, total: results.length });
  }),

  http.get('/api/notifications', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    const failure = maybeFail();
    if (failure) return failure;

    const institutions = scopedInstitutions(user);
    const campaigns = scopedCampaigns(user);
    const pending = institutions.filter((item) => item.approvalStatus === 'pending').length;
    const zakatPending = campaigns.filter(
      (item) => item.zakatEligible === 'pending_review',
    ).length;
    const needsAttention = institutions.filter(
      (item) => !item.areaSqm || item.landStatus === 'no_map',
    ).length;
    const upcoming = db.events
      .filter((event) => event.status === 'published' && new Date(event.startDateTime) > new Date())
      .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime))[0];

    const items: NotificationItem[] = [...db.customNotifications];
    if (pending > 0) {
      items.push({
        id: 'ntf-pending',
        messageKey: 'notifications.pendingApprovals',
        params: { count: pending },
        href: '/workflow/approvals',
        tone: 'warning',
        createdAt: new Date(Date.now() - 3_600_000).toISOString(),
        read: false,
      });
    }
    if (zakatPending > 0) {
      items.push({
        id: 'ntf-zakat',
        messageKey: 'notifications.zakatReview',
        params: { count: zakatPending },
        href: '/workflow/approvals',
        tone: 'info',
        createdAt: new Date(Date.now() - 7_200_000).toISOString(),
        read: false,
      });
    }
    if (needsAttention > 0) {
      items.push({
        id: 'ntf-quality',
        messageKey: 'notifications.dataQuality',
        params: { count: needsAttention },
        href: '/reports',
        tone: 'warning',
        createdAt: new Date(Date.now() - 18_000_000).toISOString(),
        read: false,
      });
    }
    if (upcoming) {
      items.push({
        id: 'ntf-event',
        messageKey: 'notifications.upcomingEvent',
        params: { title: upcoming.titleAm },
        href: '/events',
        tone: 'success',
        createdAt: new Date(Date.now() - 86_400_000).toISOString(),
        read: false,
      });
    }

    return HttpResponse.json({ items, unread: items.filter((item) => !item.read).length });
  }),

  http.post('/api/audit/reveal', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    const body = (await request.json()) as { personId?: string; field?: string };
    if (!body.personId) {
      return HttpResponse.json({ message: 'MISSING_PERSON', code: 'MISSING_PERSON' }, { status: 400 });
    }
    const allowed =
      user.role === 'SUPER_ADMIN' ||
      user.role === 'ZONE_ADMIN' ||
      user.role === 'MASJID_ADMIN' ||
      user.role === 'ULAMA_COMMITTEE';
    if (!allowed) {
      return HttpResponse.json({ message: 'FORBIDDEN', code: 'FORBIDDEN' }, { status: 403 });
    }
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      userId: user.id,
      action: 'person.contact_reveal',
      entityType: 'person',
      entityId: body.personId,
      after: { field: body.field },
      ip: '10.12.4.18',
      createdAt: new Date().toISOString(),
    });
    return HttpResponse.json({ logged: true });
  }),
];
