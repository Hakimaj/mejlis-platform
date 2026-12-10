import type { Permission, Role, Scope } from '@/types';
import type { NotificationItem, ApprovalComment, SystemSettings } from '@/types/api';
import { ROLE_PERMISSIONS } from '@/lib/permissions';
import type { MockUser } from './seed/users';
import { cities, subCities, subCityAliases, zones } from './seed/geography';
import { institutions } from './seed/institutions';
import { people } from './seed/people';
import { positions } from './seed/positions';
import { campaigns, donations, expenses } from './seed/finance';
import { events, eventRegistrations } from './seed/events';
import { auditLogs, users } from './seed/users';
import { documents } from './seed/documents';
import { announcements } from './seed/announcements';
import { feeSchedules, members, membershipPayments } from './seed/membership';

export const db = {
  zones,
  cities,
  subCities,
  subCityAliases,
  institutions,
  people,
  positions,
  campaigns,
  donations,
  expenses,
  events,
  eventRegistrations,
  users,
  auditLogs,
  documents,
  announcements,
  feeSchedules,
  members,
  membershipPayments,
  publicReports: [] as Array<{
    id: string;
    institutionId?: string;
    type: 'wrong_info' | 'closed' | 'new_place' | 'other';
    message: string;
    contactPhone?: string;
    status: 'new' | 'in_review' | 'resolved' | 'dismissed';
    createdAt: string;
    updatedAt: string;
  }>,
  membershipLookupFailures: new Map<string,{count:number;lockedUntil:number}>(),
  approvalComments: new Map<string, ApprovalComment[]>(),
  customNotifications: [] as NotificationItem[],
  roleRequests: [
    {
      id: 'rr-001',
      userId: 'u-masjid',
      userName: 'ኢማም ሁሴን ዓሊ',
      requestedRole: 'ZONE_ADMIN',
      zoneId: 'z-bahirdar' as string | undefined,
      status: 'pending',
      submittedAt: new Date(Date.now() - 86_400_000).toISOString(),
    },
  ],
  rolePermissions: Object.fromEntries(
    Object.entries(ROLE_PERMISSIONS).map(([r, perms]) => [r, [...perms]]),
  ) as Record<Role, Permission[]>,
  settings: {
    organization: {
      nameAm: 'የአማራ ክልል እስልምና ጉዳዮች ከፍተኛ ምክር ቤት',
      nameEn: 'Amhara Region Islamic Affairs Supreme Council',
      address: 'Bahir Dar, Amhara Region, Ethiopia',
      phone: '+251 58 220 1234',
      email: 'info@amhara-islamic.org',
    },
    gateways: [
      {
        id: 'telebirr',
        name: 'Telebirr',
        enabled: true,
        mode: 'test',
        maskedKey: 'tb_test_••••••••9a2f',
        webhookUrl: 'https://api.amhara-islamic.org/webhooks/telebirr',
      },
      {
        id: 'chapa',
        name: 'Chapa',
        enabled: true,
        mode: 'test',
        maskedKey: 'ch_test_••••••••41bc',
        webhookUrl: 'https://api.amhara-islamic.org/webhooks/chapa',
      },
      {
        id: 'arifpay',
        name: 'Arifpay',
        enabled: true,
        mode: 'test',
        maskedKey: 'ap_test_••••••••7e11',
        webhookUrl: 'https://api.amhara-islamic.org/webhooks/arifpay',
      },
      {
        id: 'santimpay',
        name: 'SantimPay',
        enabled: false,
        mode: 'test',
        maskedKey: 'sp_test_••••••••00d4',
        webhookUrl: 'https://api.amhara-islamic.org/webhooks/santimpay',
      },
    ],
    templates: {
      smsAm: 'ውድ {donor_name}፣ ለ«{campaign}» የለገሱት {amount} በሰላም ደርሷል። እናመሰግናለን!',
      smsEn: 'Dear {donor_name}, your donation of {amount} to {campaign} was received. JazakAllahu Khayran!',
      emailAm: 'ውድ {donor_name}፣ ለ{campaign} ያደረጉት {amount} ልገሳ ተመዝግቧል።',
      emailEn: 'Dear {donor_name}, thank you for donating {amount} to {campaign}.',
    },
    fundRules: {
      expenseApprovalThreshold: 10000,
      receiptRequiredThreshold: 10000,
      zakatEligibleCategories: ['food', 'transport', 'labor'],
    },
    security: {
      sessionTimeoutMinutes: 20,
      minPasswordLength: 8,
    },
    backup: {
      lastBackupAt: new Date(Date.now() - 6 * 3_600_000).toISOString(),
      status: 'healthy',
    },
    publicSite: {
      heroTextAm: 'በተረቱ የላቀ ህዝብ አገልግሎት',
      heroTextEn: 'Transparent service for the community',
      contactPhone: '+251 58 220 1234',
      contactEmail: 'info@amhara-islamic.org',
      social: {},
      minDonation: 10,
      maxDonation: 500000,
      suggestedAmounts: [100, 500, 1000, 5000],
      nisabValue: 550000,
      nisabUpdatedAt: new Date().toISOString(),
      zakatGuidanceAm: 'ይህ የዘካ መመሪያ ነው። ለማረጋገጥ የዑለማ ምክር ይጠይቁ።',
      zakatGuidanceEn: 'This is zakat guidance. Please consult qualified scholars for individual rulings.',
      donorWall: 'consenting',
      receiptFooterText: 'Thank you for supporting the Amhara Region Islamic Affairs Council.',
      maintenanceMode: false,
    },
  } as SystemSettings,
};

export function findUserById(id: string): MockUser | undefined {
  return db.users.find((user) => user.id === id);
}

export function scopeOf(user: MockUser): Scope {
  if (user.role === 'ZONE_ADMIN') return { kind: 'zone', zoneId: user.zoneId };
  if (user.role === 'MASJID_ADMIN') {
    return { kind: 'institution', institutionId: user.institutionId, zoneId: user.zoneId };
  }
  return { kind: 'region' };
}

export function isInstitutionInScope(user: MockUser, institutionId?: string) {
  if (user.role === 'SUPER_ADMIN') return true;
  const scope = scopeOf(user);
  if (scope.kind === 'institution') return institutionId === scope.institutionId;
  if (scope.kind === 'zone') {
    const institution = db.institutions.find((item) => item.id === institutionId);
    return !institution || institution.zoneId === scope.zoneId;
  }
  return true;
}

export function scopedInstitutions(user: MockUser, zoneFilter?: string | null) {
  const scope = scopeOf(user);
  return db.institutions.filter((institution) => {
    if (scope.kind === 'institution') return institution.id === scope.institutionId;
    if (scope.kind === 'zone') return institution.zoneId === scope.zoneId;
    if (user.role === 'SUPER_ADMIN' && zoneFilter) return institution.zoneId === zoneFilter;
    return true;
  });
}

export function scopedCampaigns(user: MockUser, zoneFilter?: string | null) {
  const scope = scopeOf(user);
  return db.campaigns.filter((campaign) => {
    if (scope.kind === 'institution') {
      return campaign.institutionId === scope.institutionId;
    }
    if (scope.kind === 'zone') {
      const institution = db.institutions.find((item) => item.id === campaign.institutionId);
      return campaign.zoneId === scope.zoneId || institution?.zoneId === scope.zoneId;
    }
    if (user.role === 'SUPER_ADMIN' && zoneFilter) {
      const institution = db.institutions.find((item) => item.id === campaign.institutionId);
      return campaign.zoneId === zoneFilter || institution?.zoneId === zoneFilter;
    }
    return true;
  });
}

export function personInScope(user: MockUser, personId: string) {
  if (user.role === 'SUPER_ADMIN') return true;
  const scope = scopeOf(user);
  const personPositions = db.positions.filter((position) => position.personId === personId);
  if (scope.kind === 'institution') {
    return personPositions.some((position) => position.institutionId === scope.institutionId);
  }
  if (scope.kind === 'zone') {
    return personPositions.some((position) => position.zoneId === scope.zoneId);
  }
  return true;
}

export function zoneNameOf(zoneId: string) {
  return db.zones.find((zone) => zone.id === zoneId);
}

export function getSubCityLabel(subCityId?: string) {
  return db.subCities.find((subCity) => subCity.id === subCityId)?.nameAm;
}

export function institutionNameOf(id?: string) {
  return db.institutions.find((institution) => institution.id === id);
}

export function appendAudit(entry: {
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
}) {
  db.auditLogs.unshift({
    ...entry,
    id: `aud-${Date.now()}-${db.auditLogs.length}`,
    ip: '10.12.4.18',
    createdAt: new Date().toISOString(),
  });
}

export function scopeLabel(user: MockUser, zoneFilter?: string | null) {
  const scope = scopeOf(user);
  if (scope.kind === 'region') {
    if (user.role === 'SUPER_ADMIN' && zoneFilter) {
      const zone = db.zones.find((item) => item.id === zoneFilter);
      return {
        kind: 'zone' as const,
        labelAm: zone?.nameAm ?? 'ዞን',
        labelEn: zone?.nameEn ?? 'Zone',
      };
    }
    return { kind: 'region' as const, labelAm: 'አማራ ክልል', labelEn: 'Amhara Region' };
  }
  if (scope.kind === 'zone') {
    const zone = db.zones.find((item) => item.id === scope.zoneId);
    return {
      kind: 'zone' as const,
      labelAm: zone?.nameAm ?? 'ዞን',
      labelEn: zone?.nameEn ?? 'Zone',
    };
  }
  const institution = db.institutions.find((item) => item.id === scope.institutionId);
  return {
    kind: 'institution' as const,
    labelAm: institution?.nameAm ?? 'መስጊድ',
    labelEn: institution?.nameEn ?? 'Masjid',
  };
}
