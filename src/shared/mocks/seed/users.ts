import type { AuditLog, User } from '@/types';

export interface MockUser extends User {
  password: string;
}

export const DEMO_PASSWORD = 'Demo@1234';

export const users: MockUser[] = [
  {
    id: 'u-super',
    name: 'ዶ/ር አብዱልከሪም መሐመድ',
    email: 'super@amhara-islamic.org',
    phone: '+251911234567',
    role: 'SUPER_ADMIN',
    isActive: true,
    lastLoginAt: new Date().toISOString(),
    password: DEMO_PASSWORD,
  },
  {
    id: 'u-zone',
    name: 'ሀጂ ሙስጠፋ ዑመር',
    email: 'zone@amhara-islamic.org',
    phone: '+251912345678',
    role: 'ZONE_ADMIN',
    zoneId: 'z-bahirdar',
    isActive: true,
    lastLoginAt: new Date(Date.now() - 86_400_000).toISOString(),
    password: DEMO_PASSWORD,
  },
  {
    id: 'u-masjid',
    name: 'ኢማም ሁሴን ዓሊ',
    email: 'masjid@amhara-islamic.org',
    phone: '+251913456789',
    role: 'MASJID_ADMIN',
    zoneId: 'z-bahirdar',
    institutionId: 'inst-m-001',
    isActive: true,
    lastLoginAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    password: DEMO_PASSWORD,
  },
  {
    id: 'u-finance',
    name: 'ወ/ሮ ፋቲማ አህመድ',
    email: 'finance@amhara-islamic.org',
    phone: '+251914567890',
    role: 'FINANCE_OFFICER',
    isActive: true,
    lastLoginAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    password: DEMO_PASSWORD,
  },
  {
    id: 'u-ulama',
    name: 'ሼክ ኢብራሂም ዩሱፍ',
    email: 'ulama@amhara-islamic.org',
    phone: '+251915678901',
    role: 'ULAMA_COMMITTEE',
    isActive: true,
    lastLoginAt: new Date(Date.now() - 5 * 86_400_000).toISOString(),
    password: DEMO_PASSWORD,
  },
  {
    id: 'u-viewer',
    name: 'አቶ ሰሊም ናሲር',
    email: 'viewer@amhara-islamic.org',
    phone: '+251916789012',
    role: 'VIEWER',
    isActive: true,
    lastLoginAt: new Date(Date.now() - 9 * 86_400_000).toISOString(),
    password: DEMO_PASSWORD,
  },
];

export function toPublicUser(user: MockUser): User {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    zoneId: user.zoneId,
    institutionId: user.institutionId,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  };
}

export const auditLogs: AuditLog[] = [
  {
    id: 'aud-001',
    userId: 'u-super',
    action: 'institution.approve',
    entityType: 'institution',
    entityId: 'inst-m-004',
    ip: '10.12.4.18',
    createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
  },
  {
    id: 'aud-002',
    userId: 'u-zone',
    action: 'person.contact_reveal',
    entityType: 'person',
    entityId: 'p-004',
    ip: '10.12.4.51',
    createdAt: new Date(Date.now() - 2.2 * 86_400_000).toISOString(),
  },
  {
    id: 'aud-003',
    userId: 'u-finance',
    action: 'expense.create',
    entityType: 'expense',
    entityId: 'exp-003',
    ip: '10.12.5.12',
    createdAt: new Date(Date.now() - 4 * 86_400_000).toISOString(),
  },
  {
    id: 'aud-004',
    userId: 'u-ulama',
    action: 'campaign.zakat_approve',
    entityType: 'campaign',
    entityId: 'camp-03',
    ip: '10.12.6.24',
    createdAt: new Date(Date.now() - 6 * 86_400_000).toISOString(),
  },
  {
    id: 'aud-005',
    userId: 'u-super',
    action: 'user.role_update',
    entityType: 'user',
    entityId: 'u-viewer',
    ip: '10.12.4.18',
    createdAt: new Date(Date.now() - 8 * 86_400_000).toISOString(),
  },
];
