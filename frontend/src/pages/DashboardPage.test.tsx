// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import React from 'react';

// Mock recharts ResponsiveContainer to avoid size calculations issues in jsdom
vi.mock('recharts', async (importOriginal) => {
  const original = await importOriginal<typeof import('recharts')>();
  return {
    ...original,
    ResponsiveContainer: ({ children }: any) => <div data-testid="responsive-container">{children}</div>,
  };
});

// Mock analytics api hooks
vi.mock('@/api/analytics', () => ({
  useKpiDashboard: () => ({
    data: {
      totalDebt: 5000000,
      collectedThisMonth: 120000,
      collectedLastMonth: 100000,
      collectionRate: 2.4,
      activeDebtors: 150,
      activeContracts: 200,
      ptpThisMonth: 85,
      ptpKeptRate: 75.5,
      tasksToday: 8,
      overdueTasksCount: 15,
      newDebtorsThisMonth: 12,
      interactionsToday: 24,
    },
    isLoading: false,
  }),
  useCollectionChart: () => ({
    data: [
      { date: '2026-06', value: 100000, label: 'Июнь' },
      { date: '2026-07', value: 120000, label: 'Июль' },
    ],
    isLoading: false,
  }),
  useStageDistribution: () => ({
    data: [
      { stageName: 'Новый', stageColor: '#3b82f6', count: 45, totalDebt: 1000000 },
      { stageName: 'Контакт установлен', stageColor: '#a855f7', count: 30, totalDebt: 800000 },
    ],
    isLoading: false,
  }),
}));

import DashboardPage from './DashboardPage';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

describe('DashboardPage Component', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders dashboard with KPI cards and charts', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <DashboardPage />
        </BrowserRouter>
      </QueryClientProvider>
    );

    // Check KPI values
    expect(screen.getByText('5.0 млн ₽')).toBeDefined(); // Total Debt
    expect(screen.getAllByText(/120.*000/)[0]).toBeDefined(); // Collected This Month
    expect(screen.getByText(/Эффективность 2.4%/)).toBeDefined(); // Collection Rate
    expect(screen.getByText('150')).toBeDefined(); // Active debtors
    expect(screen.getByText('85')).toBeDefined(); // PTP this month

    // Check titles/charts
    expect(screen.getByText('Динамика взысканий (30 дней)')).toBeDefined();
    expect(screen.getByText('Распределение по этапам')).toBeDefined();
  });
});
