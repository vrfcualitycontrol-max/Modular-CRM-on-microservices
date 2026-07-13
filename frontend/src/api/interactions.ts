import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type { Interaction, Script } from '@/types';

export const interactionsApi = {
  getByDebtor: (debtorId: string) =>
    api.get<Interaction[]>(`/interactions/debtor/${debtorId}`).then((r) => r.data),

  create: (dto: { debtorId: string; type: string; result: string; notes?: string }) =>
    api.post<Interaction>('/interactions', dto).then((r) => r.data),

  getScripts: () =>
    api.get<Script[]>('/scripts').then((r) => r.data),
};

export const useDebtorInteractions = (debtorId: string) =>
  useQuery({
    queryKey: ['debtors', debtorId, 'interactions'],
    queryFn: () => interactionsApi.getByDebtor(debtorId),
    enabled: !!debtorId,
  });

export const useCreateInteraction = (debtorId: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Omit<Parameters<typeof interactionsApi.create>[0], 'debtorId'>) =>
      interactionsApi.create({ ...dto, debtorId }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['debtors', debtorId, 'interactions'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
};

export const useScripts = () =>
  useQuery({
    queryKey: ['scripts'],
    queryFn: interactionsApi.getScripts,
  });
