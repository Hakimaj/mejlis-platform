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
const masjidsPage = lazyPage(() => import('@/features/registry/MasjidsPage'));
const placeholderPage = lazyPage(() => import('@/features/placeholders/PlaceholderPage'));

function placeholderRoute(path: string, titleKey: string, groupKey: string) {
  return {
    path,
    lazy: placeholderPage,
    handle: { titleKey, groupKey },
  };
}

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
            path: 'registry/masjids',
            lazy: masjidsPage,
            handle: { titleKey: 'nav.items.masjids', groupKey: 'nav.groups.registry' },
          },
          placeholderRoute('registry/madrasas', 'nav.items.madrasas', 'nav.groups.registry'),
          placeholderRoute('registry/harimas', 'nav.items.harimas', 'nav.groups.registry'),
          placeholderRoute('registry/iddirs', 'nav.items.iddirs', 'nav.groups.registry'),
          placeholderRoute('registry/schools', 'nav.items.schools', 'nav.groups.registry'),
          placeholderRoute('registry/charities', 'nav.items.charities', 'nav.groups.registry'),
          placeholderRoute(
            'registry/income-properties',
            'nav.items.incomeProperties',
            'nav.groups.registry',
          ),
        ],
      },
      {
        element: <PermissionBoundary permission="person.view" />,
        children: [
          placeholderRoute('people/all', 'nav.items.peopleAll', 'nav.groups.people'),
          placeholderRoute('people/zone-executives', 'nav.items.zoneExecutives', 'nav.groups.people'),
          placeholderRoute('people/ulama', 'nav.items.ulamaCouncil', 'nav.groups.people'),
          placeholderRoute('people/youth-women', 'nav.items.youthWomen', 'nav.groups.people'),
          placeholderRoute('people/scholars', 'nav.items.scholars', 'nav.groups.people'),
          placeholderRoute('people/sharia-judges', 'nav.items.shariaCourt', 'nav.groups.people'),
        ],
      },
      {
        element: <PermissionBoundary permission="campaign.view" />,
        children: [
          placeholderRoute('fundraising/campaigns', 'nav.items.campaigns', 'nav.groups.fundraising'),
        ],
      },
      {
        element: <PermissionBoundary permission="donation.view" />,
        children: [
          placeholderRoute('fundraising/donations', 'nav.items.donations', 'nav.groups.fundraising'),
        ],
      },
      {
        element: <PermissionBoundary permission="expense.view" />,
        children: [
          placeholderRoute('fundraising/expenses', 'nav.items.expenses', 'nav.groups.fundraising'),
        ],
      },
      {
        element: <PermissionBoundary permission="event.view" />,
        children: [
          placeholderRoute('events', 'nav.items.events', 'nav.groups.events'),
          placeholderRoute('events/registrations', 'nav.items.registrations', 'nav.groups.events'),
        ],
      },
      {
        element: <PermissionBoundary anyOf={['approval.view', 'campaign.approve_zakat']} />,
        children: [
          placeholderRoute('workflow/approvals', 'nav.items.approvals', 'nav.groups.workflow'),
        ],
      },
      {
        element: <PermissionBoundary permission="report.view" />,
        children: [placeholderRoute('reports', 'nav.items.reports', 'nav.groups.insights')],
      },
      {
        element: <PermissionBoundary permission="user.manage" />,
        children: [
          placeholderRoute('admin/users', 'nav.items.users', 'nav.groups.administration'),
        ],
      },
      {
        element: <PermissionBoundary permission="audit.view" />,
        children: [
          placeholderRoute('admin/audit', 'nav.items.audit', 'nav.groups.administration'),
        ],
      },
      {
        element: <PermissionBoundary permission="settings.manage" />,
        children: [
          placeholderRoute('admin/settings', 'nav.items.settings', 'nav.groups.administration'),
        ],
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
