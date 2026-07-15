// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import React from 'react';

// Mock api hooks
vi.mock('@/api/debtors', () => ({
  useContracts: () => ({
    data: {
      data: [
        {
          id: 'c-1',
          contractNumber: 'CT-101',
          debtorId: 'd-1',
          originalAmount: 15000,
          remainingDebt: 10000,
          paidAmount: 5000,
          daysOverdue: 45,
          status: 'active',
          debtor: {
            id: 'd-1',
            fullName: 'Сидоров Иван Петрович',
          }
        }
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1
    },
    isLoading: false,
  }),
}));

import ContractsPage from './ContractsPage';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

describe('ContractsPage Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders contracts table with data and columns', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <ContractsPage />
        </BrowserRouter>
      </QueryClientProvider>
    );

    // Verify page title and contract count
    expect(screen.getByText('Договоры')).toBeDefined();
    expect(screen.getByText('Всего: 1')).toBeDefined();

    // Verify contract rows and columns
    expect(screen.getByText('CT-101')).toBeDefined();
    expect(screen.getByText('Сидоров Иван Петрович')).toBeDefined();
    expect(screen.getByText(/15.*000.*₽/)).toBeDefined();
    expect(screen.getByText(/10.*000.*₽/)).toBeDefined();
    expect(screen.getByText('Активен')).toBeDefined();
  });
});
