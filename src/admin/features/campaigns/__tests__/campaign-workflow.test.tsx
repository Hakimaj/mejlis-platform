import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll } from 'vitest';
import '@/lib/i18n';
import i18n from '@/lib/i18n';
import { useAuthStore } from '@/stores/auth';
import CampaignDetailPage from '../CampaignDetailPage';

const server = setupServer(
  http.get('/api/campaigns/camp-z', () =>
    HttpResponse.json({
      campaign: {
        id: 'camp-z',
        titleAm: 'የዘካ ዘመቻ',
        description: 'Zakat support',
        category: 'zakat',
        fundType: 'zakat',
        goalAmount: 100000,
        raisedAmount: 25000,
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        status: 'pending_approval',
        zakatEligible: 'pending_review',
      },
      donorCount: 5,
      averageGift: 5000,
      gatewaySplit: [],
      donations: [],
      expenses: [],
      auditLogs: [],
    }),
  ),
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('CampaignDetailPage workflow', () => {
  it('renders workflow timeline and approval action for SUPER_ADMIN', async () => {
    await i18n.changeLanguage('en');
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: 'u-super',
        name: 'Super',
        email: 'super@amhara-islamic.org',
        phone: '+251911234567',
        role: 'SUPER_ADMIN',
        isActive: true,
      },
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/fundraising/campaigns/camp-z']}>
          <Routes>
            <Route path="/fundraising/campaigns/:id" element={<CampaignDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('የዘካ ዘመቻ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Approve/i })).toBeInTheDocument();
  });
});
