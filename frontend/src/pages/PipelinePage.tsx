import React, { useState, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { useNavigate } from 'react-router-dom';
import { Plus, GripVertical } from 'lucide-react';
import { usePipeline, useMoveContract } from '@/api/pipeline';
import { formatCurrency } from '@/lib/utils';
import type { PipelineCard, PipelineStage } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

function KanbanCard({ card, index, navigate }: { card: PipelineCard; index: number; navigate: (p: string) => void }) {
  return (
    <Draggable draggableId={card.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          style={provided.draggableProps.style as React.CSSProperties}
          className={`group rounded-xl border bg-[hsl(var(--card-bg))] transition-all cursor-pointer ${
            snapshot.isDragging
              ? 'shadow-xl rotate-[1.5deg] border-[hsl(var(--primary)/0.3)] scale-[1.02]'
              : 'border-[hsl(var(--card-border))] hover:border-[hsl(var(--primary)/0.3)] hover:shadow-md'
          }`}
          onClick={() => navigate(`/debtors/${card.debtorId}`)}
        >
          <div className="p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[hsl(var(--fg))] truncate leading-tight">
                  {card.debtor?.fullName ?? 'Неизвестный'}
                </p>
                <p className="text-xs text-[hsl(var(--fg-muted))] mt-0.5">
                  {card.debtor?.phone}
                </p>
              </div>
              <div
                {...provided.dragHandleProps}
                className="text-[hsl(var(--fg-subtle))] opacity-0 group-hover:opacity-100 transition-opacity mt-0.5 cursor-grab active:cursor-grabbing"
                onClick={(e) => e.stopPropagation()}
              >
                <GripVertical className="h-4 w-4" />
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-base font-bold text-[hsl(var(--fg))]">
                {formatCurrency(card.totalDebt)}
              </span>
              {card.daysOverdue > 0 && (
                <Badge
                  variant={card.daysOverdue <= 30 ? 'warning' : 'danger'}
                  className="text-[10px] px-1.5 py-0"
                >
                  {card.daysOverdue}д
                </Badge>
              )}
            </div>

            {card.assignedUser && (
              <p className="text-[10px] text-[hsl(var(--fg-subtle))] mt-1.5 truncate">
                👤 {card.assignedUser.fullName}
              </p>
            )}

            {card.nextActionDate && (
              <p className="text-[10px] text-[hsl(var(--primary))] mt-1 truncate">
                🗓 {new Date(card.nextActionDate).toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' })}
              </p>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
}

function KanbanColumn({ stage, navigate, isMobileActive }: {
  stage: PipelineStage;
  navigate: (p: string) => void;
  isMobileActive: boolean;
}) {
  const cards = stage.cards ?? [];
  const totalDebt = cards.reduce((s, c) => s + c.totalDebt, 0);

  return (
    <Droppable droppableId={stage.id}>
      {(provided, snapshot) => (
        <div className={`flex flex-col min-w-[280px] md:min-w-0 md:flex-1 ${!isMobileActive ? 'hidden md:flex' : 'flex'}`}>
          {/* Column header */}
          <div
            className="flex items-center justify-between px-3 py-2.5 rounded-xl mb-3 border"
            style={{
              backgroundColor: `${stage.color}18`,
              borderColor: `${stage.color}40`,
            }}
          >
            <div className="flex items-center gap-2">
              <div
                className="h-3 w-3 rounded-full shrink-0"
                style={{ backgroundColor: stage.color }}
              />
              <span className="text-sm font-semibold text-[hsl(var(--fg))] truncate max-w-32">
                {stage.name}
              </span>
              <span
                className="text-xs font-bold px-1.5 py-0.5 rounded-full text-white"
                style={{ backgroundColor: stage.color }}
              >
                {cards.length}
              </span>
            </div>
            <span className="text-xs font-medium text-[hsl(var(--fg-muted))] shrink-0">
              {formatCurrency(totalDebt)}
            </span>
          </div>

          {/* Cards drop zone */}
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 space-y-2 min-h-[100px] rounded-xl p-1 transition-all ${
              snapshot.isDraggingOver ? 'kanban-drop-active bg-[hsl(var(--primary)/0.03)] border border-dashed border-[hsl(var(--primary)/0.3)]' : ''
            }`}
          >
            {cards.map((card, index) => (
              <KanbanCard key={card.id} card={card} index={index} navigate={navigate} />
            ))}
            {provided.placeholder}
            {cards.length === 0 && !snapshot.isDraggingOver && (
              <div className="h-20 flex items-center justify-center text-xs text-[hsl(var(--fg-subtle))] border-2 border-dashed border-[hsl(var(--border))] rounded-lg">
                Нет карточек
              </div>
            )}
          </div>
        </div>
      )}
    </Droppable>
  );
}

export default function PipelinePage() {
  const navigate = useNavigate();
  const { data: stages, isLoading } = usePipeline();
  const moveContract = useMoveContract();
  const [mobileStageIdx, setMobileStageIdx] = useState(0);

  const handleDragEnd = useCallback((result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    // draggableId — это id записи ContractPipeline (card.id)
    // destination.droppableId — это id стадии (stage.id)
    moveContract.mutate({
      contractId: draggableId,
      targetStageId: destination.droppableId,
    });
  }, [moveContract]);

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6">
        <Skeleton className="h-8 w-40 mb-6" />
        <div className="flex gap-4 overflow-x-auto pb-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="min-w-[280px]">
              <Skeleton className="h-10 w-full mb-3" />
              <div className="space-y-2">
                {[1, 2, 3].map((j) => <Skeleton key={j} className="h-28 w-full" />)}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!stages || stages.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-[hsl(var(--fg-muted))]">
        Этапы Pipeline не настроены. Перейдите в Настройки → Pipeline.
      </div>
    );
  }

  const totalCards = stages.reduce((s, st) => s + (st.cards?.length ?? 0), 0);
  const totalDebt = stages.reduce((s, st) => s + (st.cards?.reduce((cs, c) => cs + c.totalDebt, 0) ?? 0), 0);

  return (
    <div className="p-4 sm:p-6 flex flex-col h-full max-h-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-[hsl(var(--fg))]">Pipeline</h1>
          <p className="text-sm text-[hsl(var(--fg-muted))] mt-0.5">
            {totalCards} карточек · {formatCurrency(totalDebt)} суммарный долг
          </p>
        </div>
      </div>

      {/* Mobile stage tabs */}
      <div className="md:hidden flex gap-2 overflow-x-auto pb-3 shrink-0 mb-4">
        {stages.map((stage, idx) => (
          <button
            key={stage.id}
            onClick={() => setMobileStageIdx(idx)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap border transition-all ${
              mobileStageIdx === idx
                ? 'text-white border-transparent'
                : 'text-[hsl(var(--fg-muted))] border-[hsl(var(--border))] bg-[hsl(var(--bg-secondary))]'
            }`}
            style={mobileStageIdx === idx ? { backgroundColor: stage.color, borderColor: stage.color } : {}}
          >
            {stage.name}
            <span className="text-xs font-bold bg-white/20 px-1 rounded">{stage.cards?.length ?? 0}</span>
          </button>
        ))}
      </div>

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4 flex-1">
          {stages.map((stage, idx) => (
            <KanbanColumn
              key={stage.id}
              stage={stage}
              navigate={navigate}
              isMobileActive={mobileStageIdx === idx}
            />
          ))}
        </div>
      </DragDropContext>
    </div>
  );
}
