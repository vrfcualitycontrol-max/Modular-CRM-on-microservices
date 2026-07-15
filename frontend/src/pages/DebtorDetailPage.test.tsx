// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import React from 'react';

// Mock react-router-dom useParams
vi.mock('react-router-dom', async (importOriginal) => {
  const original = await importOriginal<typeof import('react-router-dom')>();
  return {
    ...original,
    useParams: () => ({ id: 'd-1' }),
  };
});

// Mock api hooks
vi.mock('@/api/debtors', () => ({
  useDebtor: () => ({
    data: {
      id: 'd-1',
      firstName: 'Иван',
      lastName: 'Сидоров',
      middleName: 'Петрович',
      fullName: 'Сидоров Иван Петрович',
      phone: '79998887766',
      email: 'sidorov@mail.ru',
      passportSeries: '1234',
      passportNumber: '567890',
      birthDate: '1980-05-15',
      address: 'г. Москва, ул. Ленина, д. 1',
    },
    isLoading: false,
  }),
  useDebtorContracts: () => ({
    data: [
      { id: 'c-1', contractNumber: 'CT-101', totalAmount: 15000, remainingAmount: 10000, status: 'active', createdAt: '2026-01-01' }
    ],
    isLoading: false,
  }),
}));

vi.mock('@/api/interactions', () => ({
  useDebtorInteractions: () => ({
    data: [
      { id: 'int-1', type: 'call_outbound', result: 'answered', notes: 'Поговорили', agent: { fullName: 'Иванов Иван' }, createdAt: '2026-07-01T12:00:00Z' }
    ],
    isLoading: false,
  }),
  useCreateInteraction: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}));

vi.mock('@/api/ptp', () => ({
  useDebtorPTPs: () => ({
    data: [
      { id: 'ptp-1', promisedAmount: 5000, promisedDate: '2026-07-20T12:00:00Z', status: 'pending', createdAt: '2026-07-01T12:00:00Z' }
    ],
    isLoading: false,
  }),
  useCreatePTP: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}));

import DebtorDetailPage from './DebtorDetailPage';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

describe('DebtorDetailPage Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders debtor profiles tabs, contracts, interactions and PTPs', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <DebtorDetailPage />
        </BrowserRouter>
      </QueryClientProvider>
    );

    // Debtor information checks
    expect(screen.getAllByText('Сидоров Иван Петрович')[0]).toBeDefined();
    expect(screen.getAllByText('+7 (999) 888-77-66')[0]).toBeDefined();
    expect(screen.getAllByText('sidorov@mail.ru')[0]).toBeDefined();

    // Check addresses and passport info
    expect(screen.getByText('1234 567890')).toBeDefined(); // Passport
    expect(screen.getAllByText('г. Москва, ул. Ленина, д. 1')[0]).toBeDefined();

    // Tabs should be present
    expect(screen.getByText('Профиль')).toBeDefined();
    expect(screen.getByText('Договоры (1)')).toBeDefined();
    expect(screen.getByText('PTP (1)')).toBeDefined();
    expect(screen.getByText('История (1)')).toBeDefined();
  });
});
