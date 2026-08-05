import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from './axios';
import type { PipelineStage } from '@/types';

// ─── DTO согласован с бэкендом ──────────────────────────────────────────────
// Бэкенд: PATCH /pipeline/move с телом { contractId, targetStageId }
export interface MoveContractDto {
  contractId: string;
  targetStageId: string;
}

export const pipelineApi = {
  // GET /pipeline/stages — список стадий без карточек
  getStages: () =>
    api.get<PipelineStage[]>('/pipeline/stages').then((r) => r.data),

  // GET /pipeline/contracts — контракты, сгруппированные по стадиям (для Kanban)
  getContractsGroupedByStages: () =>
    api.get<PipelineStage[]>('/pipeline/contracts').then((r) => r.data),

  // PATCH /pipeline/move — перемещение контракта на другую стадию
  moveContract: (dto: MoveContractDto) =>
    api.patch<{ success: boolean }>('/pipeline/move', dto).then((r) => r.data),

  // POST /pipeline/stages — создать стадию (ADMIN only)
  createStage: (dto: Partial<PipelineStage>) =>
    api.post<PipelineStage>('/pipeline/stages', dto).then((r) => r.data),

  // PATCH /pipeline/stages/:id — обновить стадию (ADMIN only)
  updateStage: (id: string, dto: Partial<PipelineStage>) =>
    api.patch<PipelineStage>(`/pipeline/stages/${id}`, dto).then((r) => r.data),

  // Удаление стадий не поддерживается бэкендом (нет такого эндпоинта)
  // Используйте updateStage с isSystem=false или деактивацией
};

// ─── TanStack Query hooks ────────────────────────────────────────────────────

// Нормализует ответ бэкенда в формат PipelineStage для фронтенда
function normalizePipelineResponse(raw: any[]): PipelineStage[] {
  return raw.map((stage: any) => ({
    id: stage.stageId ?? stage.id,
    name: stage.stageName ?? stage.name,
    color: stage.color ?? '#475569',
    order: stage.order ?? 0,
    description: stage.description,
    isSystem: stage.isSystem,
    cards: (stage.contracts ?? stage.cards ?? []).map((c: any) => ({
      id: c.id ?? c.pipelineId ?? c.contractId,
      contractId: c.contractId,
      contractNumber: c.contractNumber,
      stageId: stage.stageId ?? stage.id,
      debtorId: c.debtorId,
      totalDebt: c.totalDebt ?? 0,
      daysOverdue: c.daysOverdue ?? 0,
      contractStatus: c.contractStatus,
      assignedUserId: c.assignedUserId,
      movedAt: c.movedAt,
      debtor: c.debtor ?? { id: c.debtorId, fullName: 'Неизвестный', phone: '' },
      nextActionDate: c.nextActionDate,
      nextAction: c.nextAction,
      lastInteraction: c.lastInteraction,
    })),
  }));
}

/** Загружает стадии с контрактами для отображения Kanban-доски */
export const usePipeline = () =>
  useQuery({
    queryKey: ['pipeline'],
    queryFn: () =>
      api.get<any[]>('/pipeline/contracts').then((r) => normalizePipelineResponse(r.data)),
    staleTime: 30_000,
  });

/** Загружает только список стадий (без карточек) — для форм и настроек */
export const usePipelineStages = () =>
  useQuery({
    queryKey: ['pipeline', 'stages'],
    queryFn: pipelineApi.getStages,
    staleTime: 60_000,
  });

/** Перемещение контракта на другую стадию */
export const useMoveContract = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: MoveContractDto) => pipelineApi.moveContract(dto),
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
