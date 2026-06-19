import React, { useState } from 'react';
import { Sprint } from '../types';
import { SPRINTS_DATA } from '../data';
import { Calendar, Clock, CheckCircle2, AlertTriangle, Play, ChevronDown, ChevronUp, Sliders } from 'lucide-react';

interface GanttChartProps {
  sprints: Sprint[];
  onSprintUpdate: (updatedSprint: Sprint) => void;
  startDate: string;
}

export default function GanttChart({ sprints, onSprintUpdate, startDate }: GanttChartProps) {
  const [selectedSprintId, setSelectedSprintId] = useState<number | null>(1);
  const [expandedTasksSprintId, setExpandedTasksSprintId] = useState<number | null>(1);

  // Helper to add weeks to a date
  const addWeeks = (dateStr: string, weeks: number) => {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + weeks * 7);
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Compute accumulated start/end date for each sprint based on their durations
  let currentAccumulatedWeeks = 0;
  const sprintDates = sprints.map((sprint, idx) => {
    const start = addWeeks(startDate, currentAccumulatedWeeks);
    const end = addWeeks(startDate, currentAccumulatedWeeks + sprint.durationWeeks);
    currentAccumulatedWeeks += sprint.durationWeeks;
    return { start, end };
  });

  const getStatusBadge = (status: Sprint['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-slate-50 text-slate-600 border border-slate-200">
            <CheckCircle2 size={11} /> Завершен
          </span>
        );
      case 'current':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-slate-900 text-white border border-slate-900">
            <Play size={11} /> В разработке
          </span>
        );
      case 'upcoming':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-slate-50 text-slate-400 border border-slate-200">
            <Clock size={11} /> Запланирован
          </span>
        );
    }
  };

  const getPriorityBadge = (priority: Sprint['priority']) => {
    switch (priority) {
      case 'P0':
        return <span className="text-[9px] font-bold tracking-wider uppercase bg-red-50 text-red-700 px-2 py-0.5 rounded border border-red-200">P0 (Критический)</span>;
      case 'P1':
        return <span className="text-[9px] font-bold tracking-wider uppercase bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-200">P1 (Высокий)</span>;
      case 'P2':
        return <span className="text-[9px] font-bold tracking-wider uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">P2 (Средний)</span>;
    }
  };

  return (
    <div id="gantt_container" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Sidebar: Sprints list & editor */}
      <div className="lg:col-span-4 space-y-4">
        <h3 className="text-md font-semibold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
          <Sliders className="text-slate-900" size={16} /> Управление спринтами
        </h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          Выделите отдельный спринт, чтобы изменить его параметры (прогресс, длительность) и смоделировать сдвиг сроков реализации Soft Collection CRM.
        </p>

        <div className="space-y-3">
          {sprints.map((sprint, idx) => {
            const isSelected = selectedSprintId === sprint.id;
            const dates = sprintDates[idx];
            return (
              <div
                key={sprint.id}
                onClick={() => setSelectedSprintId(sprint.id)}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex justify-between items-start gap-2 mb-1">
                  <span className="font-mono text-[9px] font-bold tracking-widest uppercase text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded">
                    {sprint.name}
                  </span>
                  {getStatusBadge(sprint.status)}
                </div>

                <h4 className="font-medium text-slate-800 text-sm mt-2">{sprint.title}</h4>
                <p className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1 font-mono">
                  <Calendar size={11} /> {dates.start} — {dates.end} ({sprint.durationWeeks} нед.)
                </p>

                {/* Micro Progress Bar */}
                <div className="mt-3">
                  <div className="flex justify-between items-center text-[10px] text-slate-500 mb-1">
                    <span>Готовность</span>
                    <span className="font-semibold font-mono">{sprint.progress}%</span>
                  </div>
                  <div className="w-full h-1 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        sprint.status === 'completed'
                          ? 'bg-slate-900'
                          : sprint.status === 'current'
                          ? 'bg-slate-900'
                          : 'bg-slate-300'
                      }`}
                      style={{ width: `${sprint.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Panel: Interactive timeline and detailed list view */}
      <div className="lg:col-span-8 space-y-6">
        {/* Timeline Visualization */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-md font-semibold text-slate-900 flex items-center gap-2 uppercase tracking-wider">
              <Calendar className="text-slate-900" size={16} /> Дорожная карта (Gantt View)
            </h3>
            <span className="text-xs font-mono text-slate-400">
              Старт: {new Date(startDate).toLocaleDateString('ru-RU')}
            </span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="min-w-[600px] space-y-3">
              {/* Header column with months or weeks */}
              <div className="grid grid-cols-12 gap-1 border-b border-slate-100 pb-2 text-[10px] font-bold text-slate-400 font-mono tracking-wider uppercase">
                <div className="col-span-3 text-left">Спринт / Название</div>
                <div className="col-span-9 grid grid-cols-11 gap-1 text-center">
                  <div className="border-r border-slate-100 py-1">Н1</div>
                  <div className="border-r border-slate-100 py-1">Н2</div>
                  <div className="border-r border-slate-100 py-1">Н3</div>
                  <div className="border-r border-slate-100 py-1">Н4</div>
                  <div className="border-r border-slate-100 py-1">Н5</div>
                  <div className="border-r border-slate-100 py-1">Н6</div>
                  <div className="border-r border-slate-100 py-1">Н7</div>
                  <div className="border-r border-slate-100 py-1">Н8</div>
                  <div className="border-r border-slate-100 py-1">Н9</div>
                  <div className="border-r border-slate-100 py-1">Н10</div>
                  <div className="py-1">Н11</div>
                </div>
              </div>

              {/* Gantt Bars */}
              {sprints.map((sprint, idx) => {
                // Determine layout indexes based on previous durations
                let precedingWeeks = 0;
                for (let i = 0; i < idx; i++) {
                  precedingWeeks += sprints[i].durationWeeks;
                }

                const startCol = precedingWeeks;
                const duration = sprint.durationWeeks;

                // Color schemes based on status
                let barColor = 'bg-slate-50 text-slate-600 hover:bg-slate-100 border-slate-200';
                if (sprint.status === 'completed') {
                  barColor = 'bg-slate-100 text-slate-800 border-slate-350 hover:bg-slate-200/80';
                } else if (sprint.status === 'current') {
                  barColor = 'bg-slate-900 text-white border-slate-900 ring-2 ring-slate-100 hover:bg-slate-950';
                }

                return (
                  <div key={sprint.id} className="grid grid-cols-12 gap-1 items-center py-1">
                    <div className="col-span-3 text-left truncate pr-2">
                      <span className="font-mono text-[9px] text-slate-400 mr-2.5">S{sprint.id}</span>
                      <span className="text-xs font-semibold text-slate-700">{sprint.title}</span>
                    </div>

                    <div className="col-span-9 grid grid-cols-11 gap-1 relative h-8 bg-slate-50 rounded-lg">
                      {/* Grid background markers */}
                      {Array.from({ length: 11 }).map((_, i) => (
                        <div key={i} className="border-r border-slate-200/40 h-full" />
                      ))}

                      {/* Floating Gantt Bar */}
                      <div
                        className={`absolute top-1 h-6 rounded flex items-center justify-between px-2 text-[10px] font-semibold font-mono border transition-all cursor-pointer ${barColor}`}
                        style={{
                          left: `${(startCol / 11) * 100}%`,
                          width: `${(duration / 11) * 100}%`,
                          zIndex: 10
                        }}
                        onClick={() => setSelectedSprintId(sprint.id)}
                      >
                        <span className="truncate">{sprint.name}</span>
                        <span className="text-[9px] opacity-75">{sprint.progress}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Detailed edit panels for the selected sprint */}
        {selectedSprintId !== null && (
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            {(() => {
              const sprint = sprints.find((s) => s.id === selectedSprintId)!;
              const idx = sprints.findIndex((s) => s.id === selectedSprintId)!;
              const dates = sprintDates[idx];
              const isFirst = selectedSprintId === 0;

              return (
                <>
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[9px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded tracking-widest uppercase">
                          {sprint.name}
                        </span>
                        {getPriorityBadge(sprint.priority)}
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 mt-1">{sprint.title}</h3>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        Период: {dates.start} — {dates.end} ({sprint.durationWeeks} нед.)
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          const statuses: Sprint['status'][] = ['completed', 'current', 'upcoming'];
                          const currentIdx = statuses.indexOf(sprint.status);
                          const nextStatus = statuses[(currentIdx + 1) % statuses.length];
                          const defaultProgress = nextStatus === 'completed' ? 100 : nextStatus === 'current' ? 40 : 0;
                          onSprintUpdate({ ...sprint, status: nextStatus, progress: defaultProgress });
                        }}
                        className="text-xs bg-slate-50 hover:bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 transition-all font-medium"
                      >
                        Сменить статус
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-200">
                    {sprint.description}
                  </p>

                  {/* Settings adjusting: Duration and progress */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-700 block">
                        Длительность спринта (в неделях):
                      </label>
                      <div className="flex items-center gap-2">
                        <button
                          disabled={sprint.durationWeeks <= 1}
                          onClick={() => onSprintUpdate({ ...sprint, durationWeeks: sprint.durationWeeks - 1 })}
                          className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center disabled:opacity-50"
                        >
                          -
                        </button>
                        <span className="font-mono font-bold text-slate-800 text-sm px-3">
                          {sprint.durationWeeks} {sprint.durationWeeks === 1 ? 'неделя' : sprint.durationWeeks <= 4 ? 'недели' : 'недель'}
                        </span>
                        <button
                          disabled={sprint.durationWeeks >= 4}
                          onClick={() => onSprintUpdate({ ...sprint, durationWeeks: sprint.durationWeeks + 1 })}
                          className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center disabled:opacity-50"
                        >
                          +
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        * Изменение длительности автоматически сдвинет сроки всех последующих спринтов.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-semibold text-slate-700">Прогресс выполнения:</label>
                        <span className="font-mono text-xs font-bold text-slate-900">{sprint.progress}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={sprint.progress}
                        onChange={(e) => {
                          const val = parseInt(e.target.value);
                          let status = sprint.status;
                          if (val === 100) status = 'completed';
                          else if (val > 0 && status === 'upcoming') status = 'current';
                          else if (val === 0 && status === 'completed') status = 'upcoming';
                          onSprintUpdate({ ...sprint, progress: val, status });
                        }}
                        className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-900"
                      />
                      <div className="flex justify-between text-[9px] text-slate-400 font-mono">
                        <span>0% (Инициализация)</span>
                        <span>50% (Тестирование)</span>
                        <span>100% (Релиз)</span>
                      </div>
                    </div>
                  </div>

                  {/* Tasks list checklist */}
                  <div className="border border-slate-150 rounded-lg overflow-hidden mt-2">
                    <button
                      onClick={() => setExpandedTasksSprintId(expandedTasksSprintId === sprint.id ? null : sprint.id)}
                      className="w-full p-4 bg-slate-50 hover:bg-slate-100/70 border-b border-slate-150 flex justify-between items-center transition-all text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      <span className="flex items-center gap-2">
                        Чек-лист ключевых задач разработки ({sprint.tasks.length} зафиксировано)
                      </span>
                      {expandedTasksSprintId === sprint.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>

                    {expandedTasksSprintId === sprint.id && (
                      <div className="p-4 bg-white space-y-3 divide-y divide-slate-100 max-h-[250px] overflow-y-auto">
                        {sprint.tasks.map((task, idx) => {
                          // Simple mock checked state tied with the sprint progress
                          const isChecked = idx / sprint.tasks.length * 100 < sprint.progress;
                          return (
                            <div key={idx} className="flex gap-2.5 items-start pt-2.5 first:pt-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                readOnly
                                className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 accent-slate-900 cursor-not-allowed"
                              />
                              <span className={`text-xs ${isChecked ? 'text-slate-400 line-through' : 'text-slate-600 font-sans leading-normal'}`}>
                                {task}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
