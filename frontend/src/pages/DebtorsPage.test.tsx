// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';

// Mock dependencies before importing the component
const mockDebtorsData = {
  data: [
    {
      id: 'd-1',
      fullName: 'Сидоров Иван Петрович',
      phone: '79998887766',
      email: 'sidorov@mail.ru',
      contracts: [
        { id: 'c-1', contractNumber: 'CT-101', totalDebt: 15000, remainingDebt: 10000, daysOverdue: 45, status: 'active' }
      ]
    }
  ],
  total: 1,
  page: 1,
  limit: 20,
  totalPages: 1
};

vi.mock('@/api/debtors', () => ({
  useDebtors: () => ({
    data: mockDebtorsData,
    isLoading: false,
  }),
  useCreateDebtor: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'usr-1', role: 'admin' },
    isAdmin: true,
    isSupervisor: true,
  }),
}));

vi.mock('../components/ui/dialog', () => ({
  Dialog: ({ children, open }: any) => open ? <div data-testid="dialog-root">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogBody: ({ children }: any) => <div>{children}</div>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));

vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open }: any) => open ? <div data-testid="dialog-root">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogBody: ({ children }: any) => <div>{children}</div>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));

import DebtorsPage from './DebtorsPage';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from '@testing-library/react';

describe('DebtorsPage Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders debtors list and table columns', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <DebtorsPage />
        </BrowserRouter>
      </QueryClientProvider>
    );

    expect(screen.getAllByText('Сидоров Иван Петрович')[0]).toBeDefined();
    expect(screen.getAllByText('CT-101')[0]).toBeDefined();
    expect(screen.getAllByText(/15.*000.*₽/)[0]).toBeDefined();
    expect(screen.getAllByText(/45\s*дн/)[0]).toBeDefined();
  });

  it('opens new debtor dialog when button clicked', async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <DebtorsPage />
        </BrowserRouter>
      </QueryClientProvider>
    );

    const addBtn = screen.getByRole('button', { name: /Добавить должника/i });
    act(() => {
      fireEvent.click(addBtn);
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Добавить должника/i })).toBeDefined();
      expect(screen.getByLabelText(/Фамилия/i)).toBeDefined();
      expect(screen.getByLabelText(/Имя/i)).toBeDefined();
      expect(screen.getByLabelText(/Телефон \*/i)).toBeDefined();
    });
  });
});
