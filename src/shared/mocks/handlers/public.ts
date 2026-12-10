import { http, HttpResponse } from 'msw';
import { amharicIncludes } from '@/lib/amharic';
import { isAnnouncementVisible, toPublicAnnouncement } from '@/lib/announcements';
import { hasPermission } from '@/lib/permissions';
import { appendAudit, db } from '../db';
import { getAuthUser } from '../request';
import { haversineKm, isPublicInstitutionVisible, normalizeInstitutionSearch, toPublicInstitution } from '@/lib/institutions';
import { applyDonationOutcome } from '@/lib/donations';
import type { MembershipPayment } from '@/types';
import { allocateMembershipAmount, maskMemberName } from '@/lib/membership';

function publicAnnouncement(id: string) {
  const announcement = db.announcements.find((item) => item.id === id);
  if (!announcement) return undefined;
  const event = announcement.linkedEventId
    ? db.events.find((item) => item.id === announcement.linkedEventId)
    : undefined;
  const campaign = announcement.linkedCampaignId
    ? db.campaigns.find((item) => item.id === announcement.linkedCampaignId)
    : undefined;
  return toPublicAnnouncement(announcement, {
    zoneNameAm: db.zones.find((item) => item.id === announcement.zoneId)?.nameAm,
    institutionNameAm: db.institutions.find((item) => item.id === announcement.institutionId)?.nameAm,
    event,
    campaign,
  });
}

export const publicHandlers = [
  http.get('/api/public/announcements', ({ request }) => {
    const url = new URL(request.url);
    const archived = url.searchParams.get('archived') === 'true';
    const category = url.searchParams.get('category');
    const zoneId = url.searchParams.get('zoneId');
    const query = (url.searchParams.get('q') ?? '').trim();
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 12), 1), 50);
    const now = new Date();

    let items = db.announcements.filter((item) => isAnnouncementVisible(item, now, archived));
    if (category) items = items.filter((item) => item.category === category);
    if (zoneId) {
      items = items.filter(
        (item) => item.scopeLevel === 'region' || !item.zoneId || item.zoneId === zoneId,
      );
    }
    if (query) {
      items = items.filter(
        (item) =>
          amharicIncludes(item.titleAm, query) ||
          amharicIncludes(item.titleEn, query) ||
          amharicIncludes(item.bodyAm, query) ||
          amharicIncludes(item.bodyEn, query),
      );
    }
    items = [...items].sort((a, b) => {
      if (url.searchParams.get('sort') !== 'newest' && a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }
      return b.publishAt.localeCompare(a.publishAt);
    });

    const total = items.length;
    return HttpResponse.json({
      items: items.slice((page - 1) * pageSize, page * pageSize).map((item) => publicAnnouncement(item.id)),
      total,
      page,
      pageSize,
    });
  }),

  http.get('/api/public/announcements/:slug', ({ request, params }) => {
    const url = new URL(request.url);
    const announcement = db.announcements.find((item) => item.slug === params.slug);
    if (!announcement) return HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
    if (url.searchParams.get('preview') === 'admin') {
      const user = getAuthUser(request);
      if (!user || !hasPermission(user.role, 'announcement.view')) {
        return HttpResponse.json({ code: 'FORBIDDEN' }, { status: 403 });
      }
      const inScope =
        user.role === 'SUPER_ADMIN' ||
        (user.role === 'ZONE_ADMIN' &&
          (announcement.scopeLevel === 'region' || announcement.zoneId === user.zoneId)) ||
        (user.role === 'MASJID_ADMIN' && announcement.institutionId === user.institutionId);
      if (!inScope) return HttpResponse.json({ code: 'FORBIDDEN' }, { status: 403 });
      return HttpResponse.json(publicAnnouncement(announcement.id));
    }
    const archived = url.searchParams.get('archived') === 'true';
    if (!isAnnouncementVisible(announcement, new Date(), archived)) {
      const expired =
        (announcement.status === 'published' || announcement.status === 'scheduled') &&
        Boolean(announcement.expiresAt && new Date(announcement.expiresAt) < new Date());
      return HttpResponse.json(
        { code: expired ? 'ANNOUNCEMENT_EXPIRED' : 'NOT_FOUND' },
        { status: expired ? 410 : 404 },
      );
    }
    return HttpResponse.json(publicAnnouncement(announcement.id));
  }),

  http.get('/api/public/campaigns/featured', () => {
    const items = db.campaigns
      .filter(
        (campaign) =>
          campaign.featured &&
          campaign.status === 'active' &&
          (campaign.fundType !== 'zakat' || campaign.zakatEligible === 'approved'),
      )
      .slice(0, 3)
      .map((campaign) => ({
        id: campaign.id,
        slug: campaign.slug ?? campaign.id,
        titleAm: campaign.titleAm,
        titleEn: campaign.titleEn,
        description: campaign.description,
        fundType: campaign.fundType,
        coverImage: campaign.coverImage,
        goalAmount: campaign.goalAmount,
        raisedAmount: campaign.raisedAmount,
        endDate: campaign.endDate,
      }));
    return HttpResponse.json({ items });
  }),

  http.get('/api/public/stats', () => {
    const approvedInstitutions = db.institutions.filter(
      (item) => item.approvalStatus === 'approved' && item.status === 'active',
    );
    const year = new Date().getFullYear();
    const totalRaisedThisYear = db.donations
      .filter(
        (donation) =>
          donation.status === 'success' && new Date(donation.createdAt).getFullYear() === year,
      )
      .reduce((sum, donation) => sum + donation.amount, 0);
    return HttpResponse.json({
      registeredMasjids: approvedInstitutions.filter((item) => item.type === 'masjid').length,
      registeredMadrasas: approvedInstitutions.filter((item) => item.type === 'madrasa').length,
      zonesCovered: new Set(approvedInstitutions.map((item) => item.zoneId)).size,
      totalRaisedThisYear,
    });
  }),

  http.get('/api/public/leaders', () => {
    const publicLeaders = db.positions
      .filter((position) => position.isActive && position.body !== 'masjid_committee')
      .map((position) => {
        const person = db.people.find((item) => item.id === position.personId);
        return person?.isPublic
          ? { id: person.id, name: person.fullName, title: position.title }
          : undefined;
      })
      .filter((leader): leader is { id: string; name: string; title: string } => Boolean(leader))
      .slice(0, 8);
    return HttpResponse.json(publicLeaders);
  }),
  http.get('/api/public/institutions', ({ request }) => {
    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    const zoneId = url.searchParams.get('zoneId');
    const subCityId = url.searchParams.get('subCityId');
    const q = normalizeInstitutionSearch(url.searchParams.get('q') ?? '');
    const requestedAmenities = url.searchParams.getAll('amenities');
    const hasJumuah = url.searchParams.get('hasJumuah') === 'true';
    const lat = Number(url.searchParams.get('lat'));
    const lng = Number(url.searchParams.get('lng'));
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 12), 1), 100);

    let items = db.institutions.filter(isPublicInstitutionVisible);
    if (type) items = items.filter((item) => item.type === type);
    if (zoneId) items = items.filter((item) => item.zoneId === zoneId);
    if (subCityId) items = items.filter((item) => item.subCityId === subCityId);
    if (q) {
      items = items.filter((item) =>
        normalizeInstitutionSearch(`${item.nameAm} ${item.nameEn ?? ''} ${item.kebele ?? ''}`).includes(q),
      );
    }
    if (hasJumuah) items = items.filter((item) => Boolean(item.jumuahTime));
    if (requestedAmenities.length) {
      items = items.filter((item) =>
        requestedAmenities.every((amenity) => item.amenities?.includes(amenity as never)),
      );
    }

    const withDistance = (item: (typeof items)[number]) => ({
      item,
      distanceKm: Number.isFinite(lat) && Number.isFinite(lng) ? haversineKm(lat, lng, item.lat!, item.lng!) : undefined,
    });
    const mapped = items.map(withDistance);
    mapped.sort((a, b) => {
      if (url.searchParams.get('sort') === 'nearest' && a.distanceKm !== undefined && b.distanceKm !== undefined) {
        return a.distanceKm - b.distanceKm;
      }
      return a.item.nameAm.localeCompare(b.item.nameAm, 'am');
    });

    const publicItems = mapped.map(({ item }) => {
      const zone = db.zones.find((zoneItem) => zoneItem.id === item.zoneId);
      const subCity = db.subCities.find((subCityItem) => subCityItem.id === item.subCityId);
      const position = db.positions.find((positionItem) => positionItem.institutionId === item.id);
      const person = position ? db.people.find((personItem) => personItem.id === position.personId) : undefined;
      return toPublicInstitution(item, {
        zoneNameAm: zone?.nameAm ?? '',
        zoneNameEn: zone?.nameEn ?? '',
        subCityNameAm: subCity?.nameAm,
        subCityNameEn: subCity?.nameEn,
      }, person?.isPublic ? person.fullName : undefined);
    });
    const total = publicItems.length;
    return HttpResponse.json({ items: publicItems.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize });
  }),
  http.get('/api/public/institutions/nearby', ({ request }) => {
    const url = new URL(request.url);
    const lat = Number(url.searchParams.get('lat'));
    const lng = Number(url.searchParams.get('lng'));
    const radiusKm = Math.max(Number(url.searchParams.get('radiusKm') ?? 5), 0.1);
    const type = url.searchParams.get('type');
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') ?? 20), 1), 100);
    const requestedAmenities = url.searchParams.getAll('amenities');
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return HttpResponse.json({ code: 'INVALID_LOCATION' }, { status: 400 });
    }
    let items = db.institutions.filter(isPublicInstitutionVisible);
    if (type) items = items.filter((item) => item.type === type);
    if (requestedAmenities.length) {
      items = items.filter((item) => requestedAmenities.every((amenity) => item.amenities?.includes(amenity as never)));
    }
    const nearby = items
      .map((item) => {
        const zone = db.zones.find((zoneItem) => zoneItem.id === item.zoneId);
        const subCity = db.subCities.find((subCityItem) => subCityItem.id === item.subCityId);
        const position = db.positions.find((positionItem) => positionItem.institutionId === item.id);
        const person = position ? db.people.find((personItem) => personItem.id === position.personId) : undefined;
        const publicItem = toPublicInstitution(item, {
          zoneNameAm: zone?.nameAm ?? '',
          zoneNameEn: zone?.nameEn ?? '',
          subCityNameAm: subCity?.nameAm,
          subCityNameEn: subCity?.nameEn,
        }, person?.isPublic ? person.fullName : undefined);
        return { ...publicItem, distanceKm: haversineKm(lat, lng, item.lat!, item.lng!) };
      })
      .filter((item) => item.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit);
    return HttpResponse.json({ items: nearby, radiusKm });
  }),
  http.get('/api/public/institutions/:id', ({ params }) => {
    const item = db.institutions.find((institution) => institution.id === params.id);
    if (!item || !isPublicInstitutionVisible(item)) {
      return HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
    }
    const zone = db.zones.find((zoneItem) => zoneItem.id === item.zoneId);
    const subCity = db.subCities.find((subCityItem) => subCityItem.id === item.subCityId);
    const position = db.positions.find((positionItem) => positionItem.institutionId === item.id);
    const person = position ? db.people.find((personItem) => personItem.id === position.personId) : undefined;
    return HttpResponse.json(toPublicInstitution(item, {
      zoneNameAm: zone?.nameAm ?? '',
      zoneNameEn: zone?.nameEn ?? '',
      subCityNameAm: subCity?.nameAm,
      subCityNameEn: subCity?.nameEn,
    }, person?.isPublic ? person.fullName : undefined));
  }),
  http.post('/api/public/reports', async ({ request }) => {
    const body = await request.json() as { institutionId?: string; type: string; message: string; contactPhone?: string; website?: string };
    if (body.website) return HttpResponse.json({ id: 'honeypot', accepted: true });
    const key = body.contactPhone || body.institutionId || 'anonymous';
    const now = Date.now();
    const recent = db.publicReports.filter((report) => {
      const reportKey = report.institutionId || '';
      return reportKey === key && now - new Date(report.createdAt).getTime() < 60_000;
    });
    if (recent.length >= 5) return HttpResponse.json({ code: 'RATE_LIMITED' }, { status: 429 });
    const createdAt = new Date().toISOString();
    const report = {
      id: `public-report-${Date.now()}`,
      institutionId: body.institutionId,
      type: body.type as 'wrong_info' | 'closed' | 'new_place' | 'other',
      message: body.message,
      contactPhone: body.contactPhone,
      status: 'new' as const,
      createdAt,
      updatedAt: createdAt,
    };
    db.publicReports.push(report);
    return HttpResponse.json(report, { status: 201 });
  }),
  http.get('/api/public/settings', () => HttpResponse.json(db.settings.publicSite)),
  http.get('/api/admin/public-reports', ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return HttpResponse.json({ code: 'UNAUTHORIZED' }, { status: 401 });
    const items = db.publicReports.filter((report) => {
      if (user.role === 'SUPER_ADMIN') return true;
      if (user.role === 'ZONE_ADMIN') {
        if (!report.institutionId) return false;
        const institution = db.institutions.find((item) => item.id === report.institutionId);
        return institution?.zoneId === user.zoneId;
      }
      return false;
    });
    return HttpResponse.json({ items });
  }),
  http.patch('/api/admin/public-reports/:id', async ({ request, params }) => {
    const user = getAuthUser(request);
    if (!user) return HttpResponse.json({ code: 'UNAUTHORIZED' }, { status: 401 });
    const report = db.publicReports.find((item) => item.id === params.id);
    if (!report) return HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
    const body = await request.json() as { status: 'new' | 'in_review' | 'resolved' | 'dismissed'; note?: string };
    report.status = body.status;
    report.updatedAt = new Date().toISOString();
    return HttpResponse.json(report);
  }),
  http.get('/api/public/campaigns', ({ request }) => {
    const url = new URL(request.url);
    const category = url.searchParams.get('category');
    const fundType = url.searchParams.get('fundType');
    const q = (url.searchParams.get('q') ?? '').trim();
    const featured = url.searchParams.get('featured') === 'true';
    const page = Math.max(Number(url.searchParams.get('page') ?? 1), 1);
    const pageSize = Math.min(Math.max(Number(url.searchParams.get('pageSize') ?? 12), 1), 100);
    let items = db.campaigns.filter((item) =>
      item.status === 'active' &&
      (item.fundType !== 'zakat' || item.zakatEligible === 'approved'),
    );
    if (category) items = items.filter((item) => item.category === category);
    if (fundType) items = items.filter((item) => item.fundType === fundType);
    if (featured) items = items.filter((item) => item.featured);
    if (q) items = items.filter((item) => amharicIncludes(item.titleAm, q) || amharicIncludes(item.titleEn, q));
    items.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.endDate.localeCompare(b.endDate));
    const publicItems = items.map((campaign) => ({
      id: campaign.id,
      slug: campaign.slug ?? campaign.id,
      titleAm: campaign.titleAm,
      titleEn: campaign.titleEn,
      publicSummaryAm: campaign.publicSummaryAm,
      publicSummaryEn: campaign.publicSummaryEn,
      description: campaign.description,
      category: campaign.category,
      fundType: campaign.fundType,
      coverImage: campaign.coverImage,
      galleryImages: (campaign.galleryImages ?? []).slice(0, 8),
      goalAmount: campaign.goalAmount,
      raisedAmount: campaign.raisedAmount,
      startDate: campaign.startDate,
      endDate: campaign.endDate,
      suggestedAmounts: campaign.suggestedAmounts ?? db.settings.publicSite.suggestedAmounts,
      allowCustomAmount: campaign.allowCustomAmount ?? true,
      minAmount: campaign.minAmount ?? db.settings.publicSite.minDonation,
      featured: Boolean(campaign.featured),
    }));
    const total = publicItems.length;
    return HttpResponse.json({ items: publicItems.slice((page - 1) * pageSize, page * pageSize), total, page, pageSize });
  }),
  http.get('/api/public/campaigns/:slug', ({ params }) => {
    const campaign = db.campaigns.find((item) => (item.slug ?? item.id) === params.slug);
    if (!campaign || campaign.status !== 'active') {
      return HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
    }
    if (campaign.fundType === 'zakat' && campaign.zakatEligible !== 'approved') {
      return HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
    }
    const successDonations = db.donations.filter((item) => item.campaignId === campaign.id && item.status === 'success');
    const publicExpenses = db.expenses
      .filter((item) => item.campaignId === campaign.id && item.approvalStatus === 'approved')
      .reduce((groups, expense) => {
        groups[expense.category] = (groups[expense.category] ?? 0) + expense.amount;
        return groups;
      }, {} as Record<string, number>);
    return HttpResponse.json({
      id: campaign.id,
      slug: campaign.slug ?? campaign.id,
      titleAm: campaign.titleAm,
      titleEn: campaign.titleEn,
      publicSummaryAm: campaign.publicSummaryAm,
      publicSummaryEn: campaign.publicSummaryEn,
      description: campaign.description,
      category: campaign.category,
      fundType: campaign.fundType,
      coverImage: campaign.coverImage,
      galleryImages: (campaign.galleryImages ?? []).slice(0, 8),
      goalAmount: campaign.goalAmount,
      raisedAmount: campaign.raisedAmount,
      donorCount: successDonations.length,
      updates: (campaign.updates ?? []).map(({ id, title, content, imageUrl, createdAt }) => ({ id, title, content, imageUrl, createdAt })),
      publicExpenseSummary: publicExpenses,
      suggestedAmounts: campaign.suggestedAmounts ?? db.settings.publicSite.suggestedAmounts,
      allowCustomAmount: campaign.allowCustomAmount ?? true,
      minAmount: campaign.minAmount ?? db.settings.publicSite.minDonation,
    });
  }),
  http.post('/api/public/donations', async ({ request }) => {
    const body = await request.json() as {
      campaignId?: string; fundType?: string; amount: number; donorName?: string; donorPhone: string;
      donorEmail?: string; anonymous: boolean; showNamePublicly: boolean; message?: string; method: string;
    };
    const settings = db.settings.publicSite;
    if (!body.amount || body.amount < settings.minDonation || body.amount > settings.maxDonation) {
      return HttpResponse.json({ code: 'INVALID_AMOUNT' }, { status: 400 });
    }
    const phone = body.donorPhone.trim();
    const normalized = phone.replace(/[\s-]/g,'').replace(/^0/, '+251').replace(/^251/, '+251');
    if (!/^\+2519\d{8}$/.test(normalized) && !/^\+2517\d{8}$/.test(normalized)) {
      return HttpResponse.json({ code: 'INVALID_PHONE' }, { status: 400 });
    }
    const campaign = body.campaignId ? db.campaigns.find((item) => item.id === body.campaignId) : undefined;
    if (body.campaignId && (!campaign || campaign.status !== 'active')) return HttpResponse.json({ code: 'CAMPAIGN_NOT_AVAILABLE' }, { status: 404 });
    const fundType = campaign?.fundType ?? body.fundType ?? 'sadaqah';
    if (fundType === 'zakat' && campaign && campaign.zakatEligible !== 'approved') return HttpResponse.json({ code: 'ZAKAT_NOT_APPROVED' }, { status: 400 });
    const now = new Date();
    const txRef = `TX-${now.toISOString().slice(0,10).replace(/-/g,'')}-${Date.now().toString(36).toUpperCase()}`;
    const donation = {
      id: `don-public-${Date.now()}`,
      campaignId: campaign?.id ?? '',
      amount: body.amount,
      currency: 'ETB' as const,
      gateway: body.method as 'telebirr' | 'chapa' | 'arifpay' | 'santimpay',
      txRef,
      status: 'pending' as const,
      donorName: body.anonymous ? undefined : body.donorName,
      donorPhone: normalized,
      isAnonymous: body.anonymous,
      showNamePublicly: body.showNamePublicly,
      donorMessage: body.message,
      source: 'public_site' as const,
      createdAt: now.toISOString(),
      timeline: [{ step: 'created', at: now.toISOString() }],
    };
    db.donations.unshift(donation);
    appendAudit({ userId: 'public', action: 'donation.public_pending', entityType: 'donation', entityId: donation.id, after: { txRef, amount: body.amount, fundType } });
    const expiresAt = new Date(now.getTime() + 30 * 60 * 1000).toISOString();
    return HttpResponse.json({ donationId: donation.id, txRef, checkoutUrl: `/pay/checkout/${encodeURIComponent(txRef)}?amount=${body.amount}`, expiresAt }, { status: 201 });
  }),
  http.get('/api/public/donations/:txRef/status', ({ params }) => {
    const donation = db.donations.find((item) => item.txRef === params.txRef);
    if (!donation) return HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
    const campaign = db.campaigns.find((item) => item.id === donation.campaignId);
    return HttpResponse.json({
      status: donation.status,
      amount: donation.amount,
      fundType: campaign?.fundType ?? 'sadaqah',
      campaignTitle: campaign?.titleAm,
      receiptNo: donation.receiptNumber,
    });
  }),
  http.post('/api/public/donations/:txRef/outcome', async ({ request, params }) => {
    const donation = db.donations.find((item) => item.txRef === params.txRef);
    if (!donation) return HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
    const body = await request.json() as { outcome: 'success' | 'failed' | 'cancelled' | 'expired' };
    const now = new Date().toISOString();
    const campaign = db.campaigns.find((item) => item.id === donation.campaignId);
    const applied = applyDonationOutcome(donation, campaign, body.outcome);
    if (!applied) return HttpResponse.json({ status: donation.status, idempotent: true });
    donation.timeline = [...(donation.timeline ?? []), { step: body.outcome, at: now }];
    if (body.outcome === 'success') {
      donation.receiptNumber = `RCPT-${Date.now().toString().slice(-8)}`;
    }
    if (body.outcome === 'success' || body.outcome === 'failed' || body.outcome === 'cancelled' || body.outcome === 'expired') {
      const matchingPayments=db.membershipPayments.filter(item=>item.txRef===params.txRef);
      matchingPayments.forEach(payment=>{
        payment.status=body.outcome==='success'?'success':body.outcome==='failed'?'failed':payment.status;
        if(body.outcome==='success'&&!payment.receiptNo) payment.receiptNo=`MR-${String(Date.now()).slice(-8)}-${payment.memberId.slice(-3)}`;
      });
    }
    appendAudit({
      userId: 'public',
      action: `donation.${body.outcome}`,
      entityType: 'donation',
      entityId: donation.id,
      after: { txRef: donation.txRef, outcome: body.outcome, amount: donation.amount },
    });
    return HttpResponse.json({ status: donation.status, idempotent: false });
  }),
  http.post('/api/public/membership/register', async ({ request }) => {
    const body = await request.json() as { fullNameAm:string; fullNameEn?:string; phone:string; institutionId:string; categoryId?:string; consent:boolean; website?:string };
    if (body.website) return HttpResponse.json({ accepted:true });
    if (!body.fullNameAm?.trim() || !body.institutionId || !body.consent) return HttpResponse.json({ code:'INVALID_REGISTRATION' },{status:400});
    const member = {
      id:`member-pending-${Date.now()}`, memberNo:'',
      fullNameAm:body.fullNameAm.trim(), fullNameEn:body.fullNameEn,
      phone:body.phone.replace(/^0/,'+251').replace(/^251/,'+251'),
      zoneId:db.institutions.find(item=>item.id===body.institutionId)?.zoneId ?? '',
      institutionId:body.institutionId, categoryId:body.categoryId,
      status:'pending' as const, joinedAt:new Date().toISOString(),
    };
    db.members.unshift(member);
    appendAudit({userId:'public',action:'membership.register',entityType:'member',entityId:member.id,after:{institutionId:member.institutionId,status:'pending'}});
    return HttpResponse.json({ reference:`REG-${Date.now().toString(36).toUpperCase()}`, status:'pending' },{status:201});
  }),
  http.post('/api/public/membership/lookup', async ({ request }) => {
    const body = await request.json() as { memberNo:string; phone:string; website?:string };
    const key=(body.memberNo||'anonymous').trim().toLowerCase();
    const lock=db.membershipLookupFailures.get(key);
    if(lock && lock.lockedUntil>Date.now()) return HttpResponse.json({code:'LOOKUP_LOCKED'},{status:429});
    if(body.website) return HttpResponse.json({code:'NOT_FOUND'},{status:404});
    const member=db.members.find(item=>item.memberNo===body.memberNo.trim() && item.phone===body.phone.replace(/^0/,'+251').replace(/^251/,'+251'));
    if(!member) {
      const next={count:(lock?.count??0)+1,lockedUntil:(lock?.count??0)+1>=5?Date.now()+15*60*1000:0};
      db.membershipLookupFailures.set(key,next);
      return HttpResponse.json({code:'NOT_FOUND'},{status:404});
    }
    db.membershipLookupFailures.delete(key);
    const institution=db.institutions.find(item=>item.id===member.institutionId);
    const masked=maskMemberName(member.fullNameAm);
    return HttpResponse.json({
      member:{id:member.id,memberNo:member.memberNo,maskedName:masked,homeMasjid:institution?.nameAm,categoryId:member.categoryId,status:member.status},
      schedules:db.feeSchedules.filter(schedule=>schedule.status==='active').map(schedule=>{
        const category=schedule.categories.find(item=>item.id===member.categoryId)??schedule.categories[0];
        const paid=db.membershipPayments.filter(payment=>payment.memberId===member.id&&payment.scheduleId===schedule.id&&payment.status==='success').reduce((sum,payment)=>sum+payment.amount,0);
        return {scheduleId:schedule.id,nameAm:schedule.nameAm,nameEn:schedule.nameEn,dueDate:schedule.dueDate,amount:category.amount,paid,outstanding:Math.max(category.amount-paid,0)};
      }),
    });
  }),
  http.post('/api/public/membership/pay', async ({ request }) => {
    const body=await request.json() as {memberNos:string[];scheduleIds:string[];method:string;payerPhone:string;amounts?:Record<string,number>};
    if(!body.memberNos?.length||!body.scheduleIds?.length) return HttpResponse.json({code:'INVALID_MEMBERSHIP_PAYMENT'},{status:400});
    let total=0;
    const entries:MembershipPayment[]=[];
    for(const memberNo of body.memberNos){
      const member=db.members.find(item=>item.memberNo===memberNo);
      if(!member) continue;
      for(const scheduleId of body.scheduleIds){
        const schedule=db.feeSchedules.find(item=>item.id===scheduleId&&item.status==='active');
        if(!schedule) continue;
        const category=schedule.categories.find(item=>item.id===member.categoryId)??schedule.categories[0];
        const amount=body.amounts?.[`${memberNo}:${scheduleId}`]??category.amount;
        total+=amount;
        const allocation=allocateMembershipAmount(amount,schedule.allocation.masjidPct,schedule.allocation.zonePct,schedule.allocation.regionPct);
        const {masjidAmount,zoneAmount,regionAmount}=allocation;
        entries.push({id:`mpayment-${Date.now()}-${entries.length}`,memberId:member.id,scheduleId,categoryId:category.id,amount,status:'pending',source:'public_site',txRef:`MTX-${Date.now().toString(36)}-${entries.length}`,receiptNo:'',paidAt:new Date().toISOString(),allocationSnapshot:{masjidAmount,zoneAmount,regionAmount}});
      }
    }
    if(!entries.length) return HttpResponse.json({code:'NO_VALID_MEMBERSHIP_ITEMS'},{status:400});
    const txRef=entries[0].txRef!;
    for(const entry of entries){entry.txRef=txRef;db.membershipPayments.push(entry);}
    const now=new Date().toISOString();
    db.donations.unshift({
      id:`don-membership-${Date.now()}`,campaignId:'',amount:total,currency:'ETB',
      gateway:body.method as 'telebirr'|'chapa'|'arifpay'|'santimpay',
      txRef,status:'pending',donorPhone:body.payerPhone.replace(/^0/,'+251').replace(/^251/,'+251'),
      isAnonymous:false,source:'membership',createdAt:now,timeline:[{step:'created',at:now}],
    });
    appendAudit({
      userId:'public',
      action:'membership.payment_pending',
      entityType:'membership_payment',
      entityId:entries[0].id,
      after:{txRef,amount:total,memberCount:body.memberNos.length,scheduleCount:body.scheduleIds.length},
    });
    return HttpResponse.json({txRef,checkoutUrl:`/pay/checkout/${encodeURIComponent(txRef)}?amount=${total}`},{status:201});
  }),
  http.get('/api/public/membership/history', ({ request })=>{
    const url=new URL(request.url);
    const memberNo=url.searchParams.get('memberNo');
    const phone=url.searchParams.get('phone');
    const member=db.members.find(item=>item.memberNo===memberNo);
    if(!member||member.phone!==phone?.replace(/^0/, '+251').replace(/^251/, '+251')) return HttpResponse.json({code:'NOT_FOUND'},{status:404});
    return HttpResponse.json(db.membershipPayments.filter(item=>item.memberId===member.id).map(item=>({...item,fullName:undefined,phone:undefined})));
  }),
  http.get('/api/public/receipts', ({ request }) => {
    const url = new URL(request.url);
    const txRef = url.searchParams.get('txRef');
    const phoneInput = url.searchParams.get('phone') ?? '';
    const normalizedPhone = phoneInput.replace(/[\s-]/g, '').replace(/^0/, '+251').replace(/^251/, '+251');
    const phone = normalizedPhone;
    const donation = db.donations.find((item) => item.txRef === txRef && item.donorPhone === phone);
    if (!donation || donation.status !== 'success' || !donation.receiptNumber) {
      return HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
    }
    const campaign = db.campaigns.find((item) => item.id === donation.campaignId);
    return HttpResponse.json({
      receiptNo: donation.receiptNumber,
      txRef: donation.txRef,
      amount: donation.amount,
      fundType: campaign?.fundType ?? 'sadaqah',
      campaignTitle: campaign?.titleAm,
      donorName: donation.isAnonymous ? undefined : donation.donorName,
      createdAt: donation.createdAt,
    });
  }),
];
