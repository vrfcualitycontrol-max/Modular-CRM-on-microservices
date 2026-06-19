import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type { MoveCardDto, PipelineCard, PipelineStage } from '@/types';

export const pipelineApi = {
  getStages: () =>
    api.get<PipelineStage[]>('/pipeline/stages').then((r) => r.data),

  getCards: (stageId?: string) =>
    api.get<PipelineCard[]>('/pipeline/cards', { params: { stageId } }).then((r) => r.data),

  getAllWithCards: () =>
    api.get<PipelineStage[]>('/pipeline/stages?includeCards=true').then((r) => r.data),

  moveCard: (id: string, dto: MoveCardDto) =>
    api.patch<PipelineCard>(`/pipeline/cards/${id}`, dto).then((r) => r.data),

  createStage: (dto: Partial<PipelineStage>) =>
    api.post<PipelineStage>('/pipeline/stages', dto).then((r) => r.data),

  updateStage: (id: string, dto: Partial<PipelineStage>) =>
    api.patch<PipelineStage>(`/pipeline/stages/${id}`, dto).then((r) => r.data),

  deleteStage: (id: string) =>
    api.delete(`/pipeline/stages/${id}`).then((r) => r.data),
};

export const usePipeline = () =>
  useQuery({
    queryKey: ['pipeline'],
    queryFn: pipelineApi.getAllWithCards,
    staleTime: 30_000,
  });

export const usePipelineStages = () =>
  useQuery({
    queryKey: ['pipeline', 'stages'],
    queryFn: pipelineApi.getStages,
    staleTime: 60_000,
  });

export const useMoveCard = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: MoveCardDto }) =>
      pipelineApi.moveCard(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pipeline'] }),
  });
};

export const useCreatePipelineStage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: pipelineApi.createStage,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pipeline'] }),
  });
};

export const useUpdatePipelineStage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Partial<PipelineStage> }) =>
      pipelineApi.updateStage(id, dto),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pipeline'] }),
  });
};

export const useDeletePipelineStage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: pipelineApi.deleteStage,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pipeline'] }),
  });
};
