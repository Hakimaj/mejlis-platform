import { api, buildQuery } from '@/shared/api/client';
import type { PublicAmenity } from '@/types';
import type {
  NearbyInstitution,
  PublicAnnouncementList,
  PublicAnnouncementParams,
  PublicInstitution,
} from '@/types/api';
import type { PublicAnnouncement } from '@/types';

export interface PublicCampaignCard {
  id: string;
  slug: string;
  titleAm: string;
  titleEn?: string;
  description: string;
  fundType: string;
  coverImage?: string;
  goalAmount: number;
  raisedAmount: number;
  endDate: string;
}

export interface PublicStats {
  registeredMasjids: number;
  registeredMadrasas: number;
  zonesCovered: number;
  totalRaisedThisYear: number;
}

export interface PublicLeader {
  id: string;
  name: string;
  title: string;
}

export const publicApi = {
  announcements: (params: PublicAnnouncementParams = {}) =>
    api.get<PublicAnnouncementList>(
      `/public/announcements${buildQuery({
        page: params.page,
        pageSize: params.pageSize,
        category: params.category,
        zoneId: params.zoneId,
        q: params.q,
        archived: params.archived,
        sort: params.sort,
      })}`,
    ),
  announcement: (slug: string, archived = false, preview = false) =>
    api.get<PublicAnnouncement>(
      `/public/announcements/${encodeURIComponent(slug)}${buildQuery({ archived, preview: preview ? 'admin' : undefined })}`,
    ),
  featuredCampaigns: () => api.get<{ items: PublicCampaignCard[] }>('/public/campaigns/featured'),
  stats: () => api.get<PublicStats>('/public/stats'),
  leaders: () => api.get<PublicLeader[]>('/public/leaders'),
  institutions: (params: {
    type?: string;
    zoneId?: string;
    subCityId?: string;
    q?: string;
    amenities?: PublicAmenity[];
    hasJumuah?: boolean;
    lat?: number;
    lng?: number;
    sort?: 'name' | 'nearest';
    page?: number;
    pageSize?: number;
  } = {}) =>
    api.get<{ items: PublicInstitution[]; total: number; page: number; pageSize: number }>((() => {
      const query = buildQuery({
        type: params.type,
        zoneId: params.zoneId,
        subCityId: params.subCityId,
        q: params.q,
        hasJumuah: params.hasJumuah,
        lat: params.lat,
        lng: params.lng,
        sort: params.sort,
        page: params.page,
        pageSize: params.pageSize,
      });
      const amenities = params.amenities?.length
        ? `${query ? '&' : '?'}${params.amenities.map((value) => `amenities=${encodeURIComponent(value)}`).join('&')}`
        : '';
      return `/public/institutions${query}${amenities}`;
    })()),
  institution: (id: string) =>
    api.get<PublicInstitution>(`/public/institutions/${encodeURIComponent(id)}`),
  nearby: (params: { lat: number; lng: number; radiusKm: number; type?: string; amenities?: PublicAmenity[]; limit?: number }) =>
    api.get<{ items: NearbyInstitution[]; radiusKm: number }>(
      `/public/institutions/nearby${buildQuery({
        lat: params.lat,
        lng: params.lng,
        radiusKm: params.radiusKm,
        type: params.type,
        limit: params.limit,
      })}${params.amenities?.length ? `&${params.amenities.map((value) => `amenities=${encodeURIComponent(value)}`).join('&')}` : ''}`,
    ),
  report: (input: { institutionId?: string; type: 'wrong_info' | 'closed' | 'new_place' | 'other'; message: string; contactPhone?: string; website?: string }) =>
    api.post<{ id: string; accepted?: boolean }>('/public/reports', input),
  adminReports: () =>
    api.get<{ items: Array<{ id: string; institutionId?: string; type: string; message: string; status: string; createdAt: string }> }>('/admin/public-reports'),
  updateAdminReport: (id: string, status: 'new' | 'in_review' | 'resolved' | 'dismissed') =>
    api.patch<{ id: string }>(`/admin/public-reports/${id}`, { status }),
  publicCampaigns: (params: { category?: string; fundType?: string; q?: string; featured?: boolean; page?: number; pageSize?: number } = {}) =>
    api.get<{ items: any[]; total: number; page: number; pageSize: number }>(
      `/public/campaigns${buildQuery(params as never)}`,
    ),
  publicCampaign: (slug: string) => api.get<any>(`/public/campaigns/${encodeURIComponent(slug)}`),
  createPublicDonation: (input: any) => api.post<{ donationId: string; txRef: string; checkoutUrl: string; expiresAt: string }>('/public/donations', input),
  publicDonationStatus: (txRef: string) => api.get<{ status: string; amount: number; fundType: string; campaignTitle?: string; receiptNo?: string }>(`/public/donations/${encodeURIComponent(txRef)}/status`),
  publicDonationOutcome: (txRef: string, outcome: 'success' | 'failed' | 'cancelled' | 'expired') =>
    api.post<{ status: string; idempotent: boolean }>(`/public/donations/${encodeURIComponent(txRef)}/outcome`, { outcome }),
  publicReceipt: (txRef: string, phone: string) =>
    api.get<any>(`/public/receipts${buildQuery({ txRef, phone })}`),
  publicSettings: () => api.get<any>('/public/settings'),
  membershipRegister: (input:any)=>api.post<{reference:string;status:string}>('/public/membership/register',input),
  membershipLookup:(input:{memberNo:string;phone:string;website?:string})=>api.post<any>('/public/membership/lookup',input),
  membershipPay:(input:{memberNos:string[];scheduleIds:string[];method:string;payerPhone:string;amounts?:Record<string,number>})=>api.post<{txRef:string;checkoutUrl:string}>('/public/membership/pay',input),
  membershipHistory:(memberNo:string,phone:string)=>api.get<any[]>(`/public/membership/history${buildQuery({memberNo,phone})}`),
};
