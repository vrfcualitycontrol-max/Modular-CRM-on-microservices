import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type { PTP, CreatePTPDto } from '@/types';

export const ptpApi = {
  getByDebtor: (debtorId: string) =>
    api.get<PTP[]>(`/ptp/debtor/${debtorId}`).then((r) => r.data),

  create: (dto: CreatePTPDto) =>
    api.post<PTP>('/ptp', dto).then((r) => r.data),
};

export const useDebtorPTPs = (debtorId: string) =>
  useQuery({
    queryKey: ['debtors', debtorId, 'ptps'],
    queryFn: () => ptpApi.getByDebtor(debtorId),
    enabled: !!debtorId,
  });

export const useCreatePTP = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ptpApi.create,
    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: ['debtors', variables.debtorId, 'ptps'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
};
