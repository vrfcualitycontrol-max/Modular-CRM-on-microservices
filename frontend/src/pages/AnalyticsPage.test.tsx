// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// ─── Recharts mock ─────────────────────────────────────────────────────────────
vi.mock('recharts', async (importOriginal) => {
  const original = await importOriginal<typeof import('recharts')>();
  return {
    ...original,
    ResponsiveContainer: ({ children }: any) => (
      <div data-testid="responsive-container">{children}</div>
    ),
  };
});

// ─── Auth store mock (static, hoisted) ────────────────────────────────────────
const mockAuthState = { user: { id: 'u1', email: 'a@a.com', fullName: 'Admin', role: 'admin' } };
vi.mock('@/store/authStore', () => ({
  useAuthStore: vi.fn(() => mockAuthState),
}));

// ─── Analytics API mock ────────────────────────────────────────────────────────
const mockKpi = {
  totalDebt: 5_000_000,
  collectedThisMonth: 120_000,
  collectedLastMonth: 100_000,
  collectionRate: 2.4,
  activeDebtors: 150,
  activeContracts: 200,
  ptpThisMonth: 85,
  ptpKeptRate: 75.5,
  tasksToday: 8,
  overdueTasksCount: 15,
  newDebtorsThisMonth: 12,
  interactionsToday: 24,
};

const mockRefetch = vi.fn();

vi.mock('@/api/analytics', () => ({
  useKpiDashboard: vi.fn(() => ({ data: mockKpi, isLoading: false, refetch: mockRefetch })),
  useCollectionChart: vi.fn(() => ({
    data: [
      { date: '2026-06-01', value: 100_000 },
      { date: '2026-07-01', value: 120_000 },
    ],
    isLoading: false,
  })),
  useStageDistribution: vi.fn(() => ({
    data: [
      { stageName: 'Новый', stageColor: '#3B82F6', count: 45, totalDebt: 1_000_000 },
      { stageName: 'Контакт', stageColor: '#6366F1', count: 30, totalDebt: 800_000 },
    ],
    isLoading: false,
  })),
  useInteractionStats: vi.fn(() => ({
    data: [
      { type: 'call_outbound', count: 120 },
      { type: 'sms', count: 45 },
    ],
    isLoading: false,
  })),
  useExportReport: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
  useExportDebtors: vi.fn(() => ({ mutate: vi.fn(), isPending: false })),
}));

// ─── Static import ─────────────────────────────────────────────────────────────
import AnalyticsPage from './AnalyticsPage';
import { useAuthStore } from '@/store/authStore';
import {
  useKpiDashboard,
  useCollectionChart,
  useExportReport,
} from '@/api/analytics';

function renderPage() {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <BrowserRouter>
        <AnalyticsPage />
      </BrowserRouter>
    </QueryClientProvider>,
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────
describe('AnalyticsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useAuthStore as any).mockReturnValue(mockAuthState);
    (useKpiDashboard as any).mockReturnValue({ data: mockKpi, isLoading: false, refetch: mockRefetch });
    (useCollectionChart as any).mockReturnValue({
      data: [{ date: '2026-07-01', value: 120_000 }],
      isLoading: false,
    });
  });
  afterEach(cleanup);

  it('renders page heading for admin user', () => {
    renderPage();
    expect(screen.getByText('Аналитика')).toBeDefined();
    expect(screen.getByText(/KPI, графики, экспорт данных/)).toBeDefined();
  });

  it('renders access denied for collector role', () => {
    (useAuthStore as any).mockReturnValue({
      user: { id: 'u2', role: 'collector' },
    });
    renderPage();
    expect(screen.getByText(/Аналитика доступна только для руководителей/)).toBeDefined();
  });

  it('does NOT show access denied for admin role', () => {
    renderPage();
    expect(screen.queryByText(/Аналитика доступна только для руководителей/)).toBeNull();
  });

  it('shows period selector buttons', () => {
    renderPage();
    expect(screen.getByText('Неделя')).toBeDefined();
    expect(screen.getByText('Месяц')).toBeDefined();
    expect(screen.getByText('Квартал')).toBeDefined();
  });

  it('renders export button', () => {
    renderPage();
    expect(screen.getByText('Экспорт Excel')).toBeDefined();
  });

  it('shows KPI card: collections', () => {
    renderPage();
    expect(screen.getByText('Взыскано')).toBeDefined();
    expect(screen.getByText(/Эффективность 2.4%/)).toBeDefined();
  });

  it('shows KPI card: active debtors count', () => {
    renderPage();
    expect(screen.getByText('Активных должников')).toBeDefined();
    expect(screen.getByText('150')).toBeDefined();
  });

  it('shows KPI card: PTP rate', () => {
    renderPage();
    expect(screen.getByText('PTP выполнение')).toBeDefined();
    expect(screen.getByText('76%')).toBeDefined();
  });

  it('shows KPI card: interactions today', () => {
    renderPage();
    expect(screen.getByText('Контактов сегодня')).toBeDefined();
    expect(screen.getByText('24')).toBeDefined();
  });

  it('renders collection chart container', () => {
    renderPage();
    expect(screen.getByText('Динамика взысканий')).toBeDefined();
    expect(screen.getAllByTestId('responsive-container').length).toBeGreaterThan(0);
  });

  it('renders stage distribution chart', () => {
    renderPage();
    expect(screen.getByText('Долг по этапам Pipeline')).toBeDefined();
  });

  it('renders interaction types section', () => {
    renderPage();
    expect(screen.getByText('Типы взаимодействий')).toBeDefined();
  });

  it('shows interaction type labels', () => {
    renderPage();
    expect(screen.getByText('Исход. звонок')).toBeDefined();
    expect(screen.getByText('SMS')).toBeDefined();
  });

  it('calls export mutation when export button is clicked', () => {
    const mockMutate = vi.fn();
    (useExportReport as any).mockReturnValue({ mutate: mockMutate, isPending: false });
    renderPage();
    const exportBtn = screen.getByText('Экспорт Excel');
    fireEvent.click(exportBtn);
    expect(mockMutate).toHaveBeenCalledOnce();
  });

  it('does not crash when KPI data is loading', () => {
    (useKpiDashboard as any).mockReturnValue({ data: undefined, isLoading: true, refetch: mockRefetch });
    // Should render without throwing - the KPI section shows skeletons
    expect(() => renderPage()).not.toThrow();
    // Page heading should still appear
    expect(screen.getByText('Аналитика')).toBeDefined();
  });

  it('shows "Нет данных" when collection chart has no data', () => {
    (useCollectionChart as any).mockReturnValue({ data: [], isLoading: false });
    renderPage();
    expect(screen.getByText('Нет данных')).toBeDefined();
  });

  it('period selector defaults to Месяц active', () => {
    renderPage();
    // The "Месяц" button should have active styles
    const monthBtn = screen.getByText('Месяц');
    expect(monthBtn.className).toContain('bg-');
  });
});
