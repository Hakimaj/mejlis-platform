import type { ComponentType } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import LoginPage from '@/features/auth/LoginPage';
import TwoFactorPage from '@/features/auth/TwoFactorPage';
import ForgotPasswordPage from '@/features/auth/ForgotPasswordPage';
import ResetPasswordPage from '@/features/auth/ResetPasswordPage';
import { ForbiddenPage } from '@/features/errors/ForbiddenPage';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import { RouteErrorPage } from '@/features/errors/RouteErrorPage';
import { ProtectedRoute } from './ProtectedRoute';
import { PermissionBoundary } from './PermissionBoundary';

const lazyPage =
  (loader: () => Promise<{ default: ComponentType }>) =>
  async () => ({ Component: (await loader()).default });

const dashboardPage = lazyPage(() => import('@/features/dashboard/DashboardPage'));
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

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/verify-2fa', element: <TwoFactorPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        lazy: dashboardPage,
        handle: { titleKey: 'nav.items.dashboard', groupKey: 'nav.groups.overview' },
      },
      {
        element: <PermissionBoundary permission="institution.view" />,
        children: [
          {
            path: 'registry/:type',
            lazy: registryListPage,
            handle: { titleKey: 'nav.groups.registry', groupKey: 'nav.groups.registry' },
          },
          {
            element: <PermissionBoundary permission="institution.create" />,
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
            element: <PermissionBoundary permission="institution.edit" />,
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
        element: <PermissionBoundary permission="person.view" />,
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
        element: <PermissionBoundary permission="campaign.view" />,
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
            element: <PermissionBoundary permission="campaign.create" />,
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
        element: <PermissionBoundary permission="donation.view" />,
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
        element: <PermissionBoundary permission="expense.view" />,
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
        element: <PermissionBoundary permission="event.view" />,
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
        element: <PermissionBoundary anyOf={['approval.view', 'campaign.approve_zakat']} />,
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
        element: <PermissionBoundary permission="report.view" />,
        children: [
          {
            path: 'reports',
            lazy: reportsPage,
            handle: { titleKey: 'nav.items.reports', groupKey: 'nav.groups.insights' },
          },
        ],
      },
      {
        element: <PermissionBoundary permission="user.manage" />,
        children: [
          {
            path: 'admin/users',
            lazy: usersPage,
            handle: { titleKey: 'nav.items.users', groupKey: 'nav.groups.administration' },
          },
        ],
      },
      {
        element: <PermissionBoundary permission="audit.view" />,
        children: [
          {
            path: 'admin/audit',
            lazy: auditLogPage,
            handle: { titleKey: 'nav.items.audit', groupKey: 'nav.groups.administration' },
          },
        ],
      },
      {
        element: <PermissionBoundary permission="settings.manage" />,
        children: [
          {
            path: 'admin/settings',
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
        element: <ForbiddenPage />,
        handle: { titleKey: 'errors.forbiddenTitle' },
      },
      {
        path: '*',
        element: <NotFoundPage />,
        handle: { titleKey: 'errors.notFoundTitle' },
      },
    ],
  },
]);
