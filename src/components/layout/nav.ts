import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  BookMarked,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  HandCoins,
  Handshake,
  HeartHandshake,
  LandPlot,
  LayoutDashboard,
  Megaphone,
  ReceiptText,
  Scale,
  School,
  ScrollText,
  Settings,
  Store,
  UserCog,
  Users,
  UsersRound,
} from 'lucide-react';
import type { Permission } from '@/types';

export interface NavItem {
  key: string;
  path: string;
  labelKey: string;
  icon: LucideIcon;
  permissions?: Permission[];
  match?: 'any' | 'all';
}

export interface NavGroup {
  key: string;
  labelKey: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'overview',
    labelKey: 'nav.groups.overview',
    items: [
      {
        key: 'dashboard',
        path: '/',
        labelKey: 'nav.items.dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    key: 'registry',
    labelKey: 'nav.groups.registry',
    items: [
      {
        key: 'masjids',
        path: '/registry/masjids',
        labelKey: 'nav.items.masjids',
        icon: Building2,
        permissions: ['institution.view'],
      },
      {
        key: 'madrasas',
        path: '/registry/madrasas',
        labelKey: 'nav.items.madrasas',
        icon: BookOpen,
        permissions: ['institution.view'],
      },
      {
        key: 'harimas',
        path: '/registry/harimas',
        labelKey: 'nav.items.harimas',
        icon: LandPlot,
        permissions: ['institution.view'],
      },
      {
        key: 'iddirs',
        path: '/registry/iddirs',
        labelKey: 'nav.items.iddirs',
        icon: Handshake,
        permissions: ['institution.view'],
      },
      {
        key: 'schools',
        path: '/registry/schools',
        labelKey: 'nav.items.schools',
        icon: School,
        permissions: ['institution.view'],
      },
      {
        key: 'charities',
        path: '/registry/charities',
        labelKey: 'nav.items.charities',
        icon: HeartHandshake,
        permissions: ['institution.view'],
      },
      {
        key: 'income-properties',
        path: '/registry/income-properties',
        labelKey: 'nav.items.incomeProperties',
        icon: Store,
        permissions: ['institution.view'],
      },
    ],
  },
  {
    key: 'people',
    labelKey: 'nav.groups.people',
    items: [
      {
        key: 'people-all',
        path: '/people/all',
        labelKey: 'nav.items.peopleAll',
        icon: Users,
        permissions: ['person.view'],
      },
      {
        key: 'zone-executives',
        path: '/people/zone-executives',
        labelKey: 'nav.items.zoneExecutives',
        icon: BriefcaseBusiness,
        permissions: ['person.view'],
      },
      {
        key: 'ulama',
        path: '/people/ulama',
        labelKey: 'nav.items.ulamaCouncil',
        icon: BookMarked,
        permissions: ['person.view'],
      },
      {
        key: 'youth-women',
        path: '/people/youth-women',
        labelKey: 'nav.items.youthWomen',
        icon: UsersRound,
        permissions: ['person.view'],
      },
      {
        key: 'scholars',
        path: '/people/scholars',
        labelKey: 'nav.items.scholars',
        icon: GraduationCap,
        permissions: ['person.view'],
      },
      {
        key: 'sharia-judges',
        path: '/people/sharia-judges',
        labelKey: 'nav.items.shariaCourt',
        icon: Scale,
        permissions: ['person.view'],
      },
    ],
  },
  {
    key: 'fundraising',
    labelKey: 'nav.groups.fundraising',
    items: [
      {
        key: 'campaigns',
        path: '/fundraising/campaigns',
        labelKey: 'nav.items.campaigns',
        icon: Megaphone,
        permissions: ['campaign.view'],
      },
      {
        key: 'donations',
        path: '/fundraising/donations',
        labelKey: 'nav.items.donations',
        icon: HandCoins,
        permissions: ['donation.view'],
      },
      {
        key: 'expenses',
        path: '/fundraising/expenses',
        labelKey: 'nav.items.expenses',
        icon: ReceiptText,
        permissions: ['expense.view'],
      },
    ],
  },
  {
    key: 'events',
    labelKey: 'nav.groups.events',
    items: [
      {
        key: 'events',
        path: '/events',
        labelKey: 'nav.items.events',
        icon: CalendarDays,
        permissions: ['event.view'],
      },
      {
        key: 'registrations',
        path: '/events/registrations',
        labelKey: 'nav.items.registrations',
        icon: ClipboardList,
        permissions: ['event.view'],
      },
    ],
  },
  {
    key: 'workflow',
    labelKey: 'nav.groups.workflow',
    items: [
      {
        key: 'approvals',
        path: '/workflow/approvals',
        labelKey: 'nav.items.approvals',
        icon: ClipboardCheck,
        permissions: ['approval.view', 'campaign.approve_zakat'],
        match: 'any',
      },
    ],
  },
  {
    key: 'insights',
    labelKey: 'nav.groups.insights',
    items: [
      {
        key: 'reports',
        path: '/reports',
        labelKey: 'nav.items.reports',
        icon: BarChart3,
        permissions: ['report.view'],
      },
    ],
  },
  {
    key: 'administration',
    labelKey: 'nav.groups.administration',
    items: [
      {
        key: 'users',
        path: '/admin/users',
        labelKey: 'nav.items.users',
        icon: UserCog,
        permissions: ['user.manage'],
      },
      {
        key: 'audit',
        path: '/admin/audit',
        labelKey: 'nav.items.audit',
        icon: ScrollText,
        permissions: ['audit.view'],
      },
      {
        key: 'settings',
        path: '/admin/settings',
        labelKey: 'nav.items.settings',
        icon: Settings,
        permissions: ['settings.manage'],
      },
    ],
  },
];

export function isNavItemAllowed(
  item: NavItem,
  can: (permission: Permission) => boolean,
  canAny: (permissions: Permission[]) => boolean,
) {
  if (!item.permissions || item.permissions.length === 0) return true;
  return item.match === 'any' ? canAny(item.permissions) : item.permissions.every(can);
}
