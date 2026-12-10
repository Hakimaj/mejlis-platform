import type { ComponentType } from 'react';
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom';
import { adminPath } from '@/lib/admin-path';
import { RouteErrorFallback } from '@/components/common/RouteErrorFallback';
import type { Permission } from '@/types';

const lazyPage =
  (loader: () => Promise<{ default: ComponentType }>) =>
  async () => ({ Component: (await loader()).default });
const permissionBoundary = (permission: Permission) => async () => {
  const { PermissionBoundary } = await import('./PermissionBoundary');
  return { Component: () => <PermissionBoundary permission={permission} /> };
};
const anyPermissionBoundary = (permissions: Permission[]) => async () => {
  const { PermissionBoundary } = await import('./PermissionBoundary');
  return { Component: () => <PermissionBoundary anyOf={permissions} /> };
};
const forbiddenPage = lazyPage(() =>
  import('@/features/errors/ForbiddenPage').then((module) => ({ default: module.ForbiddenPage })),
);
const notFoundPage = lazyPage(() =>
  import('@/features/errors/NotFoundPage').then((module) => ({ default: module.NotFoundPage })),
);

const dashboardPage = lazyPage(() => import('@/features/dashboard/DashboardPage'));
const adminLayoutPage = lazyPage(() => import('./AdminLayout'));
const publicLayoutPage = lazyPage(() => import('@/public/PublicLayout'));
const loginPage = lazyPage(() => import('@/features/auth/LoginPage'));
const forgotPasswordPage = lazyPage(() => import('@/features/auth/ForgotPasswordPage'));
const resetPasswordPage = lazyPage(() => import('@/features/auth/ResetPasswordPage'));
const registryListPage = lazyPage(() => import('@/features/registry/RegistryListPage'));
const registryFormPage = lazyPage(() => import('@/features/registry/RegistryFormPage'));
const registryDetailPage = lazyPage(() => import('@/features/registry/RegistryDetailPage'));
const peopleListPage = lazyPage(() => import('@/features/people/PeopleListPage'));
const personDetailPage = lazyPage(() => import('@/features/people/PersonDetailPage'));
const settingsPage = lazyPage(() => import('@/features/settings/SettingsPage'));
const profilePage = lazyPage(() => import('@/features/settings/ProfilePage'));
const reportsPage = lazyPage(() => import('@/features/reports/ReportsPage'));
const usersPage = lazyPage(() => import('@/features/users/UsersPage'));
const auditLogPage = lazyPage(() => import('@/features/audit/AuditLogPage'));
const campaignsListPage = lazyPage(() => import('@/features/campaigns/CampaignsListPage'));
const campaignFormPage = lazyPage(() => import('@/features/campaigns/CampaignFormPage'));
const campaignDetailPage = lazyPage(() => import('@/features/campaigns/CampaignDetailPage'));
const donationsListPage = lazyPage(() => import('@/features/donations/DonationsListPage'));
const reconciliationPage = lazyPage(() => import('@/features/donations/ReconciliationPage'));
const expensesPage = lazyPage(() => import('@/features/expenses/ExpensesPage'));
const eventsListPage = lazyPage(() => import('@/features/events/EventsListPage'));
const eventDetailPage = lazyPage(() => import('@/features/events/EventDetailPage'));
const registrationsPage = lazyPage(() => import('@/features/events/RegistrationsPage'));
const approvalsPage = lazyPage(() => import('@/features/approvals/ApprovalsPage'));
const announcementsAdminPage = lazyPage(() => import('@/features/announcements/AnnouncementsAdminPage'));
const announcementFormPage = lazyPage(() => import('@/features/announcements/AnnouncementFormPage'));
const publicHomePage = lazyPage(() => import('@/public/HomePage'));
const publicAnnouncementListPage = lazyPage(() => import('@/public/AnnouncementsPage'));
const publicAnnouncementDetailPage = lazyPage(() => import('@/public/AnnouncementDetailPage'));
const publicStubPage = lazyPage(() => import('@/public/StubPage'));
const publicAboutPage = lazyPage(() => import('@/public/AboutPage'));
const publicContactPage = lazyPage(() => import('@/public/ContactPage'));
const publicDirectoryPage = lazyPage(() => import('@/public/DirectoryPage'));
const publicInstitutionDetailPage = lazyPage(() => import('@/public/InstitutionDetailPage'));
const publicGivePage = lazyPage(() => import('@/public/GivePage'));
const publicCampaignsPage = lazyPage(() => import('@/public/CampaignsPage'));
const publicCampaignDetailPage = lazyPage(() => import('@/public/CampaignDetailPage'));
const publicCheckoutPage = lazyPage(() => import('@/public/CheckoutPage'));
const publicPayResultPage = lazyPage(() => import('@/public/PayResultPage'));
const publicReceiptPage = lazyPage(() => import('@/public/ReceiptPage'));
const publicZakatPage = lazyPage(() => import('@/public/ZakatPage'));
const publicMembershipPage = lazyPage(() => import('@/public/MembershipPage'));
const publicMembershipStatusPage = lazyPage(() => import('@/public/MembershipStatusPage'));
const membershipAdminPage = lazyPage(() => import('@/features/membership/MembershipAdminPage'));
const publicFAQPage = lazyPage(() => import('@/public/FAQPage'));
const publicLegalPage = lazyPage(() => import('@/public/LegalPage'));

function LegacyAdminRedirect() {
  const location = useLocation();
  return (
    <Navigate
      to={`${adminPath(location.pathname)}${location.search}${location.hash}`}
      replace
    />
  );
}

export const router = createBrowserRouter([
  { path: '/login', element: <Navigate to={adminPath('/login')} replace /> },
  { path: '/forgot-password', element: <Navigate to={adminPath('/forgot-password')} replace /> },
  { path: '/reset-password', element: <Navigate to={adminPath('/reset-password')} replace /> },
  { path: adminPath('/login'), lazy: loginPage },
  { path: adminPath('/forgot-password'), lazy: forgotPasswordPage },
  { path: adminPath('/reset-password'), lazy: resetPasswordPage },
  {
    path: '/',
    lazy: publicLayoutPage,
    errorElement: <RouteErrorFallback isPublic />,
    children: [
      { index: true, lazy: publicHomePage },
      { path: 'announcements', lazy: publicAnnouncementListPage },
      { path: 'announcements/:slug', lazy: publicAnnouncementDetailPage },
      { path: 'about', lazy: publicAboutPage },
      { path: 'contact', lazy: publicContactPage },
      { path: 'directory/masjids', lazy: publicDirectoryPage },
      { path: 'directory/madrasas', lazy: publicDirectoryPage },
      { path: 'directory/schools', lazy: publicDirectoryPage },
      { path: 'directory/charities', lazy: publicDirectoryPage },
      { path: 'directory/:type/:id', lazy: publicInstitutionDetailPage },
      { path: 'give', lazy: publicGivePage },
      { path: 'campaigns', lazy: publicCampaignsPage },
      { path: 'campaigns/:slug', lazy: publicCampaignDetailPage },
      { path: 'zakat', lazy: publicZakatPage },
      { path: 'receipt', lazy: publicReceiptPage },
      { path: 'pay/checkout/:txRef', lazy: publicCheckoutPage },
      { path: 'pay/result', lazy: publicPayResultPage },
      { path: 'membership', lazy: publicMembershipPage },
      { path: 'membership/status', lazy: publicMembershipStatusPage },
      { path: 'faq', lazy: publicFAQPage },
      { path: 'privacy', lazy: publicLegalPage },
      { path: 'terms', lazy: publicLegalPage },
      { path: 'masjids', element: <Navigate to="/directory/masjids" replace /> },
      ...['transparency'].map((path) => ({
        path,
        lazy: publicStubPage,
      })),
    ],
  },
  {
    path: '/admin',
    lazy: adminLayoutPage,
    errorElement: <RouteErrorFallback />,
    children: [
      {
        index: true,
        lazy: dashboardPage,
        handle: { titleKey: 'nav.items.dashboard', groupKey: 'nav.groups.overview' },
      },
      {
        lazy: permissionBoundary('membership.view'),
        children: [
          { path:'membership', lazy:membershipAdminPage, handle:{titleKey:'membershipAdmin.title',groupKey:'nav.groups.membership'} },
          { path:'membership/schedules', lazy:membershipAdminPage, handle:{titleKey:'membershipAdmin.schedules',groupKey:'nav.groups.membership'} },
          { path:'membership/members', lazy:membershipAdminPage, handle:{titleKey:'membershipAdmin.members',groupKey:'nav.groups.membership'} },
          { path:'membership/payments', lazy:membershipAdminPage, handle:{titleKey:'membershipAdmin.payments',groupKey:'nav.groups.membership'} },
          { path:'membership/reports', lazy:membershipAdminPage, handle:{titleKey:'membershipAdmin.reports',groupKey:'nav.groups.membership'} },
        ],
      },
      {
        lazy: permissionBoundary('announcement.view'),
        children: [
          {
            path: 'announcements',
            lazy: announcementsAdminPage,
            handle: { titleKey: 'announcements.title', groupKey: 'announcements.communication' },
          },
          {
            lazy: permissionBoundary('announcement.create'),
            children: [
              {
                path: 'announcements/new',
                lazy: announcementFormPage,
                handle: { titleKey: 'announcements.create', groupKey: 'announcements.communication' },
              },
              {
                path: 'announcements/:id/edit',
                lazy: announcementFormPage,
                handle: { titleKey: 'announcements.edit', groupKey: 'announcements.communication' },
              },
            ],
          },
        ],
      },
      {
        lazy: permissionBoundary('institution.view'),
        children: [
          {
            path: 'registry/:type',
            lazy: registryListPage,
            handle: { titleKey: 'nav.groups.registry', groupKey: 'nav.groups.registry' },
          },
          {
            lazy: permissionBoundary('institution.create'),
            children: [
              {
                path: 'registry/:type/new',
                lazy: registryFormPage,
                handle: { titleKey: 'registry.form.createShort', groupKey: 'nav.groups.registry' },
              },
            ],
          },
          {
            path: 'registry/:type/:id',
            lazy: registryDetailPage,
            handle: { titleKey: 'nav.groups.registry', groupKey: 'nav.groups.registry' },
          },
          {
            lazy: permissionBoundary('institution.edit'),
            children: [
              {
                path: 'registry/:type/:id/edit',
                lazy: registryFormPage,
                handle: { titleKey: 'registry.form.editTitle', groupKey: 'nav.groups.registry' },
              },
            ],
          },
        ],
      },
      {
        lazy: permissionBoundary('person.view'),
        children: [
          {
            path: 'people',
            lazy: peopleListPage,
            handle: { titleKey: 'nav.items.peopleAll', groupKey: 'nav.groups.people' },
          },
          {
            path: 'people/all',
            lazy: peopleListPage,
            handle: { titleKey: 'nav.items.peopleAll', groupKey: 'nav.groups.people' },
          },
          {
            path: 'people/zone-executives',
            lazy: peopleListPage,
            handle: { titleKey: 'nav.items.zoneExecutives', groupKey: 'nav.groups.people' },
          },
          {
            path: 'people/ulama',
            lazy: peopleListPage,
            handle: { titleKey: 'nav.items.ulamaCouncil', groupKey: 'nav.groups.people' },
          },
          {
            path: 'people/ulama-council',
            lazy: peopleListPage,
            handle: { titleKey: 'nav.items.ulamaCouncil', groupKey: 'nav.groups.people' },
          },
          {
            path: 'people/youth-women',
            lazy: peopleListPage,
            handle: { titleKey: 'nav.items.youthWomen', groupKey: 'nav.groups.people' },
          },
          {
            path: 'people/scholars',
            lazy: peopleListPage,
            handle: { titleKey: 'nav.items.scholars', groupKey: 'nav.groups.people' },
          },
          {
            path: 'people/sharia-judges',
            lazy: peopleListPage,
            handle: { titleKey: 'nav.items.shariaCourt', groupKey: 'nav.groups.people' },
          },
          {
            path: 'people/:id',
            lazy: personDetailPage,
            handle: { titleKey: 'nav.items.peopleAll', groupKey: 'nav.groups.people' },
          },
        ],
      },
      {
        lazy: permissionBoundary('campaign.view'),
        children: [
          {
            path: 'fundraising/campaigns',
            lazy: campaignsListPage,
            handle: { titleKey: 'nav.items.campaigns', groupKey: 'nav.groups.fundraising' },
          },
          {
            path: 'campaigns',
            lazy: campaignsListPage,
            handle: { titleKey: 'nav.items.campaigns', groupKey: 'nav.groups.fundraising' },
          },
          {
            lazy: permissionBoundary('campaign.create'),
            children: [
              {
                path: 'fundraising/campaigns/new',
                lazy: campaignFormPage,
                handle: { titleKey: 'campaigns.form.createTitle', groupKey: 'nav.groups.fundraising' },
              },
              {
                path: 'fundraising/campaigns/:id/edit',
                lazy: campaignFormPage,
                handle: { titleKey: 'campaigns.form.editTitle', groupKey: 'nav.groups.fundraising' },
              },
            ],
          },
          {
            path: 'fundraising/campaigns/:id',
            lazy: campaignDetailPage,
            handle: { titleKey: 'nav.items.campaigns', groupKey: 'nav.groups.fundraising' },
          },
        ],
      },
      {
        lazy: permissionBoundary('donation.view'),
        children: [
          {
            path: 'fundraising/donations',
            lazy: donationsListPage,
            handle: { titleKey: 'nav.items.donations', groupKey: 'nav.groups.fundraising' },
          },
          {
            path: 'donations',
            lazy: donationsListPage,
            handle: { titleKey: 'nav.items.donations', groupKey: 'nav.groups.fundraising' },
          },
          {
            path: 'fundraising/donations/reconcile',
            lazy: reconciliationPage,
            handle: { titleKey: 'donations.reconcile', groupKey: 'nav.groups.fundraising' },
          },
        ],
      },
      {
        lazy: permissionBoundary('expense.view'),
        children: [
          {
            path: 'fundraising/expenses',
            lazy: expensesPage,
            handle: { titleKey: 'nav.items.expenses', groupKey: 'nav.groups.fundraising' },
          },
          {
            path: 'expenses',
            lazy: expensesPage,
            handle: { titleKey: 'nav.items.expenses', groupKey: 'nav.groups.fundraising' },
          },
        ],
      },
      {
        lazy: permissionBoundary('event.view'),
        children: [
          {
            path: 'events',
            lazy: eventsListPage,
            handle: { titleKey: 'nav.items.events', groupKey: 'nav.groups.events' },
          },
          {
            path: 'events/registrations',
            lazy: registrationsPage,
            handle: { titleKey: 'nav.items.registrations', groupKey: 'nav.groups.events' },
          },
          {
            path: 'events/:id',
            lazy: eventDetailPage,
            handle: { titleKey: 'nav.items.events', groupKey: 'nav.groups.events' },
          },
        ],
      },
      {
        lazy: anyPermissionBoundary(['approval.view', 'campaign.approve_zakat']),
        children: [
          {
            path: 'workflow/approvals',
            lazy: approvalsPage,
            handle: { titleKey: 'nav.items.approvals', groupKey: 'nav.groups.workflow' },
          },
          {
            path: 'approvals',
            lazy: approvalsPage,
            handle: { titleKey: 'nav.items.approvals', groupKey: 'nav.groups.workflow' },
          },
        ],
      },
      {
        lazy: permissionBoundary('report.view'),
        children: [
          {
            path: 'reports',
            lazy: reportsPage,
            handle: { titleKey: 'nav.items.reports', groupKey: 'nav.groups.insights' },
          },
        ],
      },
      {
        lazy: permissionBoundary('user.manage'),
        children: [
          {
            path: 'users',
            lazy: usersPage,
            handle: { titleKey: 'nav.items.users', groupKey: 'nav.groups.administration' },
          },
        ],
      },
      {
        lazy: permissionBoundary('audit.view'),
        children: [
          {
            path: 'audit',
            lazy: auditLogPage,
            handle: { titleKey: 'nav.items.audit', groupKey: 'nav.groups.administration' },
          },
        ],
      },
      {
        lazy: permissionBoundary('settings.manage'),
        children: [
          {
            path: 'settings',
            lazy: settingsPage,
            handle: { titleKey: 'nav.items.settings', groupKey: 'nav.groups.administration' },
          },
        ],
      },
      {
        path: 'profile',
        lazy: profilePage,
        handle: { titleKey: 'topbar.profile' },
      },
      {
        path: '403',
        lazy: forbiddenPage,
        handle: { titleKey: 'errors.forbiddenTitle' },
      },
      {
        path: '*',
        lazy: notFoundPage,
        handle: { titleKey: 'errors.notFoundTitle' },
      },
    ],
  },
  ...['/registry/*', '/people/*', '/fundraising/*', '/campaigns/*', '/donations/*', '/expenses/*', '/events/*', '/workflow/*', '/approvals', '/reports/*', '/profile', '/403'].map((path) => ({
    path,
    element: <LegacyAdminRedirect />,
  })),
]);
