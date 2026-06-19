import React, { useState, useMemo } from 'react';
import { Sprint } from '../types';
import { Calculator, Users, DollarSign, Calendar, TrendingUp, HelpCircle } from 'lucide-react';

interface BudgetCalculatorProps {
  sprints: Sprint[];
}

interface TeamMember {
  role: string;
  count: number;
  hourlyRate: number; // in USD or equivalent
  isCustom?: boolean;
}

export default function BudgetCalculator({ sprints }: BudgetCalculatorProps) {
  // Team members configuration
  const [team, setTeam] = useState<TeamMember[]>([
    { role: 'Backend Lead (NestJS)', count: 1, hourlyRate: 45 },
    { role: 'Frontend Senior (React)', count: 1, hourlyRate: 40 },
    { role: 'Fullstack / Junior Developer', count: 1, hourlyRate: 25 },
    { role: 'QA Automation Engineer', count: 0.5, hourlyRate: 30 },
    { role: 'Project Manager (PM/Agile)', count: 0.5, hourlyRate: 35 }
  ]);

  const [bufferPercent, setBufferPercent] = useState<number>(20); // Contingency Buffer
  const [currency, setCurrency] = useState<'USD' | 'RUB'>('USD');
  const usdToRubRate = 90; // Fixed Conversion Rate for estimation

  // Sprint selectors for scope modulation
  const [enabledSprints, setEnabledSprints] = useState<Record<number, boolean>>({
    0: true, // Setup
    1: true, // Auth
    2: true, // Debtors (P0)
    3: true, // Pipeline (P0)
    4: true, // Interactions (P0)
    5: true, // Payments (P1)
    6: true  // Polish (P2)
  });

  // Calculate total duration in weeks based on enabled sprints
  const totals = useMemo(() => {
    let weeks = 0;
    sprints.forEach((sprint) => {
      if (enabledSprints[sprint.id]) {
        weeks += sprint.durationWeeks;
      }
    });

    const hoursPerWeekPerFte = 40;
    
    // Total FTEs in the team
    const totalFteCount = team.reduce((acc, member) => acc + member.count, 0);
    const averageHourlyCost = team.reduce((acc, member) => acc + (member.hourlyRate * member.count), 0) / (totalFteCount || 1);
    
    // Total hours for the project
    // Approximate hours as sum of (sprint duration * team count * 40 hours)
    const baseHours = weeks * totalFteCount * hoursPerWeekPerFte;
    const bufferHours = baseHours * (bufferPercent / 100);
    const totalHours = Math.round(baseHours + bufferHours);

    // Cost calculations
    const hourlyCombinedRate = team.reduce((acc, member) => acc + (member.hourlyRate * member.count), 0);
    const baseCost = weeks * hoursPerWeekPerFte * hourlyCombinedRate;
    const bufferCost = baseCost * (bufferPercent / 100);
    const totalCost = Math.round(baseCost + bufferCost);

    return {
      weeks,
      totalHours,
      totalCost,
      averageHourlyCost: Math.round(averageHourlyCost),
      baseCost,
      bufferCost
    };
  }, [sprints, team, bufferPercent, enabledSprints]);

  // Handle member rate / counts modification
  const handleTeamChange = (index: number, field: keyof TeamMember, value: number) => {
    const updated = [...team];
    updated[index] = { ...updated[index], [field]: value } as TeamMember;
    setTeam(updated);
  };

  const formatCost = (valueInUsd: number) => {
    if (currency === 'USD') {
      return `$${valueInUsd.toLocaleString('en-US')}`;
    } else {
      return `${Math.round(valueInUsd * usdToRubRate).toLocaleString('ru-RU')} ₽`;
    }
  };

  // Compute launch date based on total weeks starting from May 27, 2026
  const getCalculatedLaunchDate = () => {
    const start = new Date('2026-05-27');
    start.setDate(start.getDate() + totals.weeks * 7);
    return start.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  };

  // Cost distribution per active sprint (Base values proportional to weeks)
  const sprintCostBreakdown = useMemo(() => {
    const hourlyCombinedRate = team.reduce((acc, member) => acc + (member.hourlyRate * member.count), 0);
    const hoursPerWeek = 40;
    
    return sprints.map((sprint) => {
      const active = enabledSprints[sprint.id];
      const costUsd = active ? Math.round(sprint.durationWeeks * hoursPerWeek * hourlyCombinedRate * (1 + bufferPercent / 100)) : 0;
      return {
        id: sprint.id,
        name: sprint.name,
        title: sprint.title,
        costUsd,
        active
      };
    });
  }, [sprints, team, enabledSprints, bufferPercent]);

  const maxSprintCost = useMemo(() => {
    return Math.max(...sprintCostBreakdown.map((s) => s.costUsd), 1);
  }, [sprintCostBreakdown]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Configuration column */}
      <div className="lg:col-span-7 space-y-6">
        {/* Team config cabinet */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5">
          <div className="flex justify-between items-center border-b border-slate-100 pb-4">
            <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900 flex items-center gap-2">
              <Users className="text-slate-900" size={15} /> Команда разработки
            </h3>
            <div className="flex bg-slate-50 p-0.5 rounded-lg border border-slate-200 text-[10px] font-mono font-bold uppercase tracking-wider">
              <button
                onClick={() => setCurrency('USD')}
                className={`px-3 py-1.5 rounded transition-all ${currency === 'USD' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-400'}`}
              >
                USD ($)
              </button>
              <button
                onClick={() => setCurrency('RUB')}
                className={`px-3 py-1.5 rounded transition-all ${currency === 'RUB' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-400'}`}
              >
                RUB (₽)
              </button>
            </div>
          </div>

          <div className="space-y-4 divide-y divide-slate-100">
            {team.map((member, index) => (
              <div key={member.role} className="flex flex-col sm:flex-row justify-between pt-4 first:pt-0 gap-3 items-start sm:items-center">
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-slate-800">{member.role}</span>
                  <span className="text-[10px] text-slate-400 block font-mono uppercase tracking-wider">
                    Ставка: {formatCost(member.hourlyRate)}/час
                  </span>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start text-xs">
                  {/* FTE Count selector */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-500">Кол-во (FTE):</span>
                    <select
                      value={member.count}
                      onChange={(e) => handleTeamChange(index, 'count', parseFloat(e.target.value))}
                      className="border border-slate-200 bg-slate-50 text-xs py-1 px-1.5 rounded text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-900"
                    >
                      <option value="0">0 (Отключен)</option>
                      <option value="0.25">0.25 (Выезд)</option>
                      <option value="0.5">0.5 (Part-time)</option>
                      <option value="1">1.0 (Full-time)</option>
                      <option value="2">2.0 (Double capacity)</option>
                    </select>
                  </div>

                  {/* Rate adjuster */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-500">Ставка ($):</span>
                    <input
                      type="number"
                      min="15"
                      max="150"
                      value={member.hourlyRate}
                      onChange={(e) => handleTeamChange(index, 'hourlyRate', Math.max(1, parseInt(e.target.value) || 0))}
                      className="w-16 border border-slate-200 bg-slate-50 text-xs py-1 px-1.5 rounded text-slate-700 font-mono text-center focus:outline-none focus:ring-1 focus:ring-slate-900"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Scope Modulation Checklist */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-4">
            <TrendingUp className="text-slate-900" size={15} /> Объем функционала (Scope MVP)
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Вы можете временно отключить вспомогательные модули или спринты (например, перенести платежную аналитику или SMS/Email-рассылки на Post-MVP фазу), чтобы оценить экономию бюджета.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {sprints.map((sprint) => {
              const enabled = enabledSprints[sprint.id];
              return (
                <label
                  key={sprint.id}
                  className={`p-4 rounded-lg border flex gap-3.0 items-start cursor-pointer transition-all ${
                    enabled
                      ? 'border-slate-900 bg-slate-50/50'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => {
                      // Prevent disabling core baseline (Sprint 0, 1, 2)
                      if (sprint.id <= 2 && !e.target.checked) return;
                      setEnabledSprints({ ...enabledSprints, [sprint.id]: e.target.checked });
                    }}
                    disabled={sprint.id <= 2}
                    className="mt-0.5 h-3.5 w-3.5 text-slate-900 rounded border-slate-300 accent-slate-900 disabled:opacity-50"
                  />
                  <div>
                    <span className="font-mono text-[9px] font-bold block bg-white border border-slate-200 text-slate-500 px-1.5 rounded w-max mt-0.5 uppercase tracking-wider">
                      {sprint.name} {sprint.id <= 2 && '(*База)'}
                    </span>
                    <span className="text-xs font-semibold block text-slate-800 mt-2">{sprint.title}</span>
                    <span className="text-[10px] text-slate-400 block mt-1 font-mono">
                      длительность: {sprint.durationWeeks} нед.
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Buffer margin parameter */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex justify-between items-center">
            <label className="text-[11px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
              Резервный буфер рисков (Contingency Buffer):
              <HelpCircle size={12} className="text-slate-400" />
            </label>
            <span className="font-mono text-xs font-bold text-slate-905">+{bufferPercent}%</span>
          </div>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="0"
              max="50"
              step="5"
              value={bufferPercent}
              onChange={(e) => setBufferPercent(parseInt(e.target.value))}
              className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-slate-900"
            />
          </div>
          <p className="text-[10px] text-slate-400 font-mono">
            * Рекомендуется закладывать 15-20% на интеграции с СМС-шлюзами и банковскими API.
          </p>
        </div>
      </div>

      {/* Financial calculations results display panel */}
      <div className="lg:col-span-5 space-y-6">
        {/* Results summary scoreboard */}
        <div className="bg-slate-950 border border-slate-900 rounded-xl p-6 text-white shadow-md space-y-6">
          <div className="flex justify-between items-center border-b border-slate-900 pb-3">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Calculator size={13} className="text-slate-400" /> Сводный расчет сметы
            </span>
            <span className="text-[9px] font-mono text-emerald-400 font-bold bg-emerald-950/20 border border-emerald-900/60 px-2.5 py-0.5 rounded uppercase tracking-widest">
              Validated
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 font-bold tracking-wider block">ИТОГОВЫЙ БЮДЖЕТ</span>
              <span className="text-2xl font-bold font-mono text-emerald-400 block tracking-tight">
                {formatCost(totals.totalCost)}
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 font-bold tracking-wider block">СРОК РЕАЛИЗАЦИИ</span>
              <span className="text-2xl font-bold font-mono text-white block tracking-tight">
                {totals.weeks} недель
              </span>
            </div>

            <div className="space-y-1 pt-3.5 border-t border-slate-900">
              <span className="text-[10px] text-slate-500 block font-bold tracking-wider">ОБЩАЯ ТРУДОЁМКОСТЬ</span>
              <span className="text-sm font-semibold font-mono text-slate-200 block">
                {totals.totalHours.toLocaleString()} ч/часов
              </span>
            </div>

            <div className="space-y-1 pt-3.5 border-t border-slate-900">
              <span className="text-[10px] text-slate-500 block font-bold tracking-wider font-mono">СТАВКА КОМАНДЫ</span>
              <span className="text-sm font-semibold font-mono text-slate-200 block">
                {formatCost(totals.averageHourlyCost)}/час
              </span>
            </div>
          </div>

          <div className="bg-slate-900/40 p-4 border border-slate-900 rounded-lg space-y-3.5 text-xs text-slate-300">
            <div className="flex justify-between font-mono">
              <span className="text-slate-500">Чистая стоимость:</span>
              <span className="text-slate-200 font-semibold">{formatCost(totals.baseCost)}</span>
            </div>
            <div className="flex justify-between font-mono">
              <span className="text-slate-500">Резерв на риски ({bufferPercent}%):</span>
              <span className="text-slate-200 font-semibold">+{formatCost(totals.bufferCost)}</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-slate-900 items-center font-semibold text-slate-200">
              <span className="flex items-center gap-1.5 text-slate-400">
                <Calendar size={13} className="text-slate-500" /> Дата запуска MVP:
              </span>
              <span className="text-emerald-400 font-mono text-xs">{getCalculatedLaunchDate()}</span>
            </div>
          </div>
        </div>

        {/* Dynamic visual price weighting chart per sprint */}
        <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
            <DollarSign className="text-slate-900" size={13} /> Вес Спринтов в бюджете CRM
          </h4>

          <div className="space-y-3.5 pt-2">
            {sprintCostBreakdown.map((sprint) => {
              const pct = (sprint.costUsd / maxSprintCost) * 100;

              return (
                <div key={sprint.id} className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-sans">
                    <span className={`font-semibold ${sprint.active ? 'text-slate-700' : 'text-slate-450 font-normal'}`}>
                      {sprint.name} — {sprint.title}
                    </span>
                    <span className="font-mono text-slate-500">
                      {sprint.active ? formatCost(sprint.costUsd) : 'Отключен'}
                    </span>
                  </div>

                  <div className="w-full h-2 bg-slate-100 rounded overflow-hidden flex">
                    <div
                      className={`h-full rounded transition-all duration-300 ${
                        !sprint.active ? 'bg-slate-200' : 'bg-slate-900'
                      }`}
                      style={{ width: `${sprint.active ? pct : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
