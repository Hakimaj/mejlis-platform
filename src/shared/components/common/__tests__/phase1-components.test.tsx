import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import '@/lib/i18n';
import i18n from '@/lib/i18n';
import { useAuthStore } from '@/stores/auth';
import { Can } from '@/components/common/Can';
import { PhoneText } from '@/components/common/PhoneText';
import { MoneyText } from '@/components/common/MoneyText';
import { DateText } from '@/components/common/DateText';
import { useUiStore } from '@/stores/ui';

function renderWithProviders(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Phase 1 shared components', () => {
  beforeEach(() => {
    useUiStore.setState({ language: 'en', calendar: 'ethiopian' });
    void i18n.changeLanguage('en');
  });

  it('enforces role permissions in <Can>', () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: 'u-viewer',
        name: 'Viewer',
        email: 'viewer@amhara-islamic.org',
        phone: '+251916789012',
        role: 'VIEWER',
        isActive: true,
      },
    });

    renderWithProviders(
      <div>
        <Can permission="institution.view">
          <span>visible-to-viewer</span>
        </Can>
        <Can permission="institution.create" fallback={<span>no-create</span>}>
          <span>hidden-create</span>
        </Can>
      </div>,
    );

    expect(screen.getByText('visible-to-viewer')).toBeInTheDocument();
    expect(screen.queryByText('hidden-create')).not.toBeInTheDocument();
    expect(screen.getByText('no-create')).toBeInTheDocument();
  });

  it('masks phone numbers and only renders reveal button for permitted roles', () => {
    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: 'u-finance',
        name: 'Finance',
        email: 'finance@amhara-islamic.org',
        phone: '+251914567890',
        role: 'FINANCE_OFFICER',
        isActive: true,
      },
    });

    const { rerender } = renderWithProviders(<PhoneText phone="+251911234580" personId="p-001" />);
    expect(screen.getByText('+251 91* *** *80')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    useAuthStore.setState({
      status: 'authenticated',
      user: {
        id: 'u-ulama',
        name: 'Ulama',
        email: 'ulama@amhara-islamic.org',
        phone: '+251915678901',
        role: 'ULAMA_COMMITTEE',
        isActive: true,
      },
    });

    const client = new QueryClient();
    rerender(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <PhoneText phone="+251911234580" personId="p-001" />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('renders MoneyText in ETB and DateText in the selected calendar', () => {
    renderWithProviders(
      <div>
        <MoneyText amount={125000} />
        <DateText value="2023-09-12T12:00:00.000Z" />
      </div>,
    );
    expect(screen.getByText('ETB 125,000.00')).toBeInTheDocument();
    expect(screen.getByText(/Meskerem 2016/)).toBeInTheDocument();
  });
});
