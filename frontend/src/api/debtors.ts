import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type {
  Contract,
  CreateDebtorDto,
  Debtor,
  DebtorFilters,
  DebtorListItem,
  Interaction,
  PaginatedResponse,
  PTP,
  CreatePTPDto,
} from '@/types';

export const debtorsApi = {
  list: (filters: DebtorFilters = {}) =>
    api.get<PaginatedResponse<DebtorListItem>>('/debtors', { params: filters }).then((r) => r.data),

  get: (id: string) => api.get<Debtor>(`/debtors/${id}`).then((r) => r.data),

  create: (dto: CreateDebtorDto) => api.post<Debtor>('/debtors', dto).then((r) => r.data),

  update: (id: string, dto: Partial<CreateDebtorDto>) =>
    api.patch<Debtor>(`/debtors/${id}`, dto).then((r) => r.data),

  delete: (id: string) => api.delete(`/debtors/${id}`).then((r) => r.data),

  // Contracts
  getContracts: (debtorId: string) =>
    api.get<Contract[]>(`/debtors/${debtorId}/contracts`).then((r) => r.data),

  // Interactions
  getInteractions: (debtorId: string) =>
    api.get<Interaction[]>(`/debtors/${debtorId}/interactions`).then((r) => r.data),

  createInteraction: (debtorId: string, dto: Partial<Interaction>) =>
    api.post<Interaction>(`/debtors/${debtorId}/interactions`, dto).then((r) => r.data),

  // PTP
  getPTPs: (debtorId: string) =>
    api.get<PTP[]>(`/debtors/${debtorId}/ptps`).then((r) => r.data),

  createPTP: (dto: CreatePTPDto) =>
    api.post<PTP>('/ptp', dto).then((r) => r.data),
};

// ---- Contracts standalone ----
export const contractsApi = {
  list: (params?: { search?: string; status?: string; page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Contract>>('/debtors/contracts/all', { params }).then((r) => r.data),
};

// ---- Hooks ----
export const useDebtors = (filters: DebtorFilters = {}) =>
  useQuery({
    queryKey: ['debtors', filters],
    queryFn: () => debtorsApi.list(filters),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

export const useDebtor = (id: string) =>
  useQuery({
    queryKey: ['debtors', id],
    queryFn: () => debtorsApi.get(id),
    enabled: !!id,
  });

export const useDebtorContracts = (debtorId: string) =>
  useQuery({
    queryKey: ['debtors', debtorId, 'contracts'],
    queryFn: () => debtorsApi.getContracts(debtorId),
    enabled: !!debtorId,
  });

export const useDebtorInteractions = (debtorId: string) =>
  useQuery({
    queryKey: ['debtors', debtorId, 'interactions'],
    queryFn: () => debtorsApi.getInteractions(debtorId),
    enabled: !!debtorId,
  });

export const useDebtorPTPs = (debtorId: string) =>
  useQuery({
    queryKey: ['debtors', debtorId, 'ptps'],
    queryFn: () => debtorsApi.getPTPs(debtorId),
    enabled: !!debtorId,
  });

export const useContracts = (params?: { search?: string; status?: string; page?: number; limit?: number }) =>
  useQuery({
    queryKey: ['contracts', params],
    queryFn: () => contractsApi.list(params),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

export const useCreateDebtor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: debtorsApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['debtors'] }),
  });
};

export const useUpdateDebtor = (id: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Partial<CreateDebtorDto>) => debtorsApi.update(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['debtors', id] });
      qc.invalidateQueries({ queryKey: ['debtors'] });
    },
  });
};

export const useCreateInteraction = (debtorId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Partial<Interaction>) => debtorsApi.createInteraction(debtorId, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['debtors', debtorId, 'interactions'] }),
  });
};

export const useCreatePTP = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: debtorsApi.createPTP,
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['debtors', variables.debtorId, 'ptps'] });
    },
  });
};
