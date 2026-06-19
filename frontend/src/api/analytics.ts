import { useMutation, useQuery } from '@tanstack/react-query';
import api from './axios';
import type { ChartDataPoint, InteractionStats, KpiDashboard, StageDistribution } from '@/types';
import { downloadBlob } from '@/lib/utils';

export interface AnalyticsFilters {
  from?: string;
  to?: string;
  period?: 'week' | 'month' | 'quarter' | 'year';
  agentId?: string;
}

export const analyticsApi = {
  kpiDashboard: () =>
    api.get<KpiDashboard>('/analytics/kpi/dashboard').then((r) => r.data),

  collectionChart: (filters: AnalyticsFilters = {}) =>
    api.get<ChartDataPoint[]>('/analytics/collection-chart', { params: filters }).then((r) => r.data),

  stageDistribution: () =>
    api.get<StageDistribution[]>('/analytics/stage-distribution').then((r) => r.data),

  interactionStats: (filters: AnalyticsFilters = {}) =>
    api.get<InteractionStats[]>('/analytics/interaction-stats', { params: filters }).then((r) => r.data),

  exportDebtors: async () => {
    const response = await api.get('/analytics/export/debtors', { responseType: 'blob' });
    downloadBlob(response.data as Blob, 'debtors_export.xlsx');
  },

  exportReport: async (filters: AnalyticsFilters = {}) => {
    const response = await api.get('/analytics/export/report', {
      params: filters,
      responseType: 'blob',
    });
    downloadBlob(response.data as Blob, 'analytics_report.xlsx');
  },
};

export const useKpiDashboard = () =>
  useQuery({
    queryKey: ['analytics', 'kpi'],
    queryFn: analyticsApi.kpiDashboard,
    staleTime: 60_000,
    retry: 1,
  });

export const useCollectionChart = (filters: AnalyticsFilters = {}) =>
  useQuery({
    queryKey: ['analytics', 'collection-chart', filters],
    queryFn: () => analyticsApi.collectionChart(filters),
    staleTime: 60_000,
  });

export const useStageDistribution = () =>
  useQuery({
    queryKey: ['analytics', 'stage-distribution'],
    queryFn: analyticsApi.stageDistribution,
    staleTime: 60_000,
  });

export const useInteractionStats = (filters: AnalyticsFilters = {}) =>
  useQuery({
    queryKey: ['analytics', 'interaction-stats', filters],
    queryFn: () => analyticsApi.interactionStats(filters),
    staleTime: 60_000,
  });

export const useExportDebtors = () =>
  useMutation({ mutationFn: analyticsApi.exportDebtors });

export const useExportReport = () =>
  useMutation({ mutationFn: analyticsApi.exportReport });
