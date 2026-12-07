import type { Scope } from '@/types';
import type { MockUser } from './seed/users';
import { cities, subCities, zones } from './seed/geography';
import { institutions } from './seed/institutions';
import { people } from './seed/people';
import { positions } from './seed/positions';
import { campaigns, donations, expenses } from './seed/finance';
import { events, eventRegistrations } from './seed/events';
import { auditLogs, users } from './seed/users';
import { documents } from './seed/documents';

export const db = {
  zones,
  cities,
  subCities,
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

export function scopeLabel(user: MockUser) {
  const scope = scopeOf(user);
  if (scope.kind === 'region') {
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
