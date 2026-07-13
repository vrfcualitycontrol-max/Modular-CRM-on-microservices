import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type {
  Contract,
  CreateDebtorDto,
  Debtor,
  DebtorFilters,
  DebtorListItem,
  PaginatedResponse,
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
