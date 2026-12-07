import { describe, expect, it } from 'vitest';
import {
  ALL_PERMISSIONS,
  ROLE_PERMISSIONS,
  hasPermission,
  scopeForRole,
} from '@/lib/permissions';

describe('role permissions', () => {
  it('gives the super admin every permission', () => {
    ALL_PERMISSIONS.forEach((permission) => {
      expect(hasPermission('SUPER_ADMIN', permission)).toBe(true);
    });
  });

  it('keeps viewers read-only', () => {
    expect(hasPermission('VIEWER', 'institution.view')).toBe(true);
    expect(hasPermission('VIEWER', 'institution.create')).toBe(false);
    expect(hasPermission('VIEWER', 'campaign.approve_zakat')).toBe(false);
    expect(hasPermission('VIEWER', 'person.view_contact')).toBe(false);
  });

  it('lets the Ulama committee approve zakat but not institutions', () => {
    expect(hasPermission('ULAMA_COMMITTEE', 'campaign.approve_zakat')).toBe(true);
    expect(hasPermission('ULAMA_COMMITTEE', 'institution.approve')).toBe(false);
    expect(hasPermission('ULAMA_COMMITTEE', 'person.view_contact')).toBe(true);
  });

  it('does not allow finance officers to see private contact data', () => {
    expect(hasPermission('FINANCE_OFFICER', 'expense.create')).toBe(true);
    expect(hasPermission('FINANCE_OFFICER', 'person.view_contact')).toBe(false);
  });

  it('never gives zone or masjid administrators regional administration rights', () => {
    expect(hasPermission('ZONE_ADMIN', 'user.manage')).toBe(false);
    expect(hasPermission('MASJID_ADMIN', 'audit.view')).toBe(false);
    expect(hasPermission('ZONE_ADMIN', 'institution.approve')).toBe(false);
  });

  it('does not duplicate permissions within a role', () => {
    Object.values(ROLE_PERMISSIONS).forEach((permissions) => {
      expect(new Set(permissions).size).toBe(permissions.length);
    });
  });
});

describe('scope resolution', () => {
  it('scopes zone administrators to their zone', () => {
    expect(scopeForRole('ZONE_ADMIN', 'z-bahirdar')).toEqual({
      kind: 'zone',
      zoneId: 'z-bahirdar',
    });
  });

  it('scopes masjid administrators to their institution', () => {
    expect(scopeForRole('MASJID_ADMIN', 'z-bahirdar', 'inst-m-001')).toMatchObject({
      kind: 'institution',
      institutionId: 'inst-m-001',
    });
  });

  it('scopes regional roles to the whole region', () => {
    expect(scopeForRole('FINANCE_OFFICER').kind).toBe('region');
    expect(scopeForRole('SUPER_ADMIN').kind).toBe('region');
    expect(scopeForRole('VIEWER').kind).toBe('region');
  });
});
