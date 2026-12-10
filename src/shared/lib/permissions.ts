import type { Permission, Role, Scope } from '@/types';

export const ALL_PERMISSIONS: Permission[] = [
  'institution.view',
  'institution.create',
  'institution.edit',
  'institution.approve',
  'institution.export',
  'person.view',
  'person.view_contact',
  'person.create',
  'person.edit',
  'campaign.view',
  'campaign.create',
  'campaign.approve_zakat',
  'donation.view',
  'expense.view',
  'expense.create',
  'event.view',
  'event.create',
  'approval.view',
  'report.view',
  'user.manage',
  'audit.view',
  'settings.manage',
  'announcement.view',
  'announcement.create',
  'announcement.publish',
  'announcement.approve',
  'membership.view',
  'membership.manage',
  'membership.payments',
  'membership.refund',
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: ALL_PERMISSIONS,
  ZONE_ADMIN: [
    'institution.view',
    'institution.create',
    'institution.edit',
    'institution.export',
    'person.view',
    'person.view_contact',
    'person.create',
    'person.edit',
    'campaign.view',
    'campaign.create',
    'donation.view',
    'expense.view',
    'expense.create',
    'event.view',
    'event.create',
    'approval.view',
    'report.view',
    'announcement.view',
    'announcement.create',
    'membership.view',
    'membership.manage',
    'membership.payments',
    'announcement.publish',
    'announcement.approve',
  ],
  MASJID_ADMIN: [
    'institution.view',
    'institution.edit',
    'institution.export',
    'person.view',
    'person.view_contact',
    'person.create',
    'person.edit',
    'campaign.view',
    'campaign.create',
    'donation.view',
    'expense.view',
    'expense.create',
    'event.view',
    'event.create',
    'report.view',
    'announcement.view',
    'announcement.create',
    'membership.view',
    'membership.manage',
    'membership.payments',
  ],
  FINANCE_OFFICER: [
    'institution.view',
    'person.view',
    'campaign.view',
    'donation.view',
    'expense.view',
    'expense.create',
    'approval.view',
    'report.view',
    'announcement.view',
    'membership.view',
    'membership.payments',
    'membership.refund',
  ],
  ULAMA_COMMITTEE: [
    'institution.view',
    'person.view',
    'person.view_contact',
    'campaign.view',
    'campaign.approve_zakat',
    'approval.view',
    'report.view',
    'announcement.view',
  ],
  VIEWER: [
    'institution.view',
    'person.view',
    'campaign.view',
    'donation.view',
    'expense.view',
    'event.view',
    'report.view',
    'announcement.view',
    'membership.view',
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function canAny(role: Role, permissions: Permission[]): boolean {
  return permissions.some((permission) => hasPermission(role, permission));
}

export function scopeForRole(role: Role, zoneId?: string, institutionId?: string): Scope {
  if (role === 'SUPER_ADMIN') return { kind: 'region' };
  if (role === 'ZONE_ADMIN') return { kind: 'zone', zoneId };
  if (role === 'MASJID_ADMIN') {
    return { kind: 'institution', institutionId, zoneId };
  }
  return { kind: 'region' };
}

export const ROLE_ORDER: Role[] = [
  'SUPER_ADMIN',
  'ZONE_ADMIN',
  'MASJID_ADMIN',
  'FINANCE_OFFICER',
  'ULAMA_COMMITTEE',
  'VIEWER',
];
