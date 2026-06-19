import React, { useState } from 'react';
import { SPRINTS_DATA, SCHEMA_TABLES, MODULES_DATA } from './data';
import { Sprint } from './types';
import GanttChart from './components/GanttChart';
import SchemaVisualizer from './components/SchemaVisualizer';
import BudgetCalculator from './components/BudgetCalculator';
import ApiNavigator from './components/ApiNavigator';
import CollectorSimulator from './components/CollectorSimulator';
import GeminiArchitect from './components/GeminiArchitect';

import {
  Layers,
  Calendar,
  Database,
  Calculator,
  Terminal,
  Play,
  HelpCircle,
  Clock,
  CheckCircle2,
  PhoneCall,
  Menu,
  ChevronRight,
  Shield,
  BookOpen
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'gantt' | 'database' | 'calculator' | 'api' | 'simulator' | 'ai'>('dashboard');
  const [sprints, setSprints] = useState<Sprint[]>(SPRINTS_DATA);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Baseline start date of the project
  const projectStartDate = '2026-05-27';

  const handleSprintUpdate = (updatedSprint: Sprint) => {
    setSprints(sprints.map((s) => (s.id === updatedSprint.id ? updatedSprint : s)));
  };

  // Compute total progress
  const overallProgress = Math.round(
    sprints.reduce((acc, s) => acc + s.progress * s.durationWeeks, 0) /
      sprints.reduce((acc, s) => acc + s.durationWeeks, 0)
  );

  const getSidebarItemClass = (tabId: typeof activeTab) => {
    const isSelected = activeTab === tabId;
    return `w-full flex items-center gap-3 px-4 py-2.5 text-xs font-medium rounded-lg transition-all border ${
      isSelected
        ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
        : 'text-slate-650 hover:text-slate-900 hover:bg-slate-100/60 border-transparent'
    }`;
  };

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans text-slate-900 antialiased">
      {/* Top Header navbar */}
      <header className="bg-white border-b border-slate-200 h-20 shrink-0 flex items-center justify-between px-8 z-10 sticky top-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 md:hidden"
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-900"></span>
            <div>
              <span className="font-mono text-[9px] font-bold text-slate-400 block tracking-widest uppercase">
                CONSTRUCTOR PLANNING PLATFORM
              </span>
              <h1 className="text-xl font-semibold text-slate-900 tracking-tight leading-none mt-1">
                Soft Collection CRM Architect
              </h1>
            </div>
          </div>
        </div>

        {/* Local states & metadata */}
        <div className="flex items-center gap-5 text-xs">
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-[10px] text-slate-500 bg-slate-50 px-3 py-1.5 rounded-md border border-slate-200">
            <Clock size={12} className="text-slate-400" />
            <span>UTC: 2026-05-27 12:09</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500">Общая готовность:</span>
            <div className="w-24 bg-slate-100 h-2 rounded-full overflow-hidden border border-slate-200">
              <div className="bg-slate-900 h-full rounded-full" style={{ width: `${overallProgress}%` }} />
            </div>
            <span className="font-semibold font-mono text-slate-900 text-xs">{overallProgress}%</span>
          </div>
        </div>
      </header>

      {/* Main Body container */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Navigation Sidebar */}
        <aside
          className={`absolute md:static top-0 bottom-0 left-0 w-72 bg-slate-50 border-r border-slate-200 flex flex-col p-6 shrink-0 transition-transform duration-300 z-25 md:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="mb-6 text-[10px] font-bold tracking-widest text-slate-400 uppercase">Проектные разделы</div>
          <div className="space-y-1.5">
            <button onClick={() => { setActiveTab('dashboard'); setSidebarOpen(false); }} className={getSidebarItemClass('dashboard')}>
              <BookOpen size={15} /> Обзор спецификации MVP
            </button>
            <button onClick={() => { setActiveTab('gantt'); setSidebarOpen(false); }} className={getSidebarItemClass('gantt')}>
              <Calendar size={15} /> Календарь спринтов (Gantt)
            </button>
            <button onClick={() => { setActiveTab('database'); setSidebarOpen(false); }} className={getSidebarItemClass('database')}>
              <Database size={15} /> Схема БД (Postgre / ERD)
            </button>
            <button onClick={() => { setActiveTab('calculator'); setSidebarOpen(false); }} className={getSidebarItemClass('calculator')}>
              <Calculator size={15} /> Калькулятор сметы и рисков
            </button>
            <button onClick={() => { setActiveTab('api'); setSidebarOpen(false); }} className={getSidebarItemClass('api')}>
              <Terminal size={15} /> API Спецификация (NestJS)
            </button>
            <button onClick={() => { setActiveTab('simulator'); setSidebarOpen(false); }} className={getSidebarItemClass('simulator')}>
              <Play size={15} /> Интерактивный симулятор CRM
            </button>
            <button onClick={() => { setActiveTab('ai'); setSidebarOpen(false); }} className={getSidebarItemClass('ai')}>
              <Shield size={15} /> ИИ-Архитектор (Gemini)
            </button>
          </div>

          <div className="mt-auto bg-white border border-slate-200 rounded-lg p-4 text-[11px] text-slate-500 space-y-2 leading-relaxed">
            <span className="font-semibold text-slate-900 block text-xs tracking-tight">Soft Collection CRM</span>
            Мягкое судебное и внесудебное взыскание, фиксация телефонных обещаний (PTP), расчет показателей KPI отдела.
          </div>
        </aside>

        {/* Sidebar Overlay mobile only */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 bg-slate-900/40 z-20 md:hidden"
          />
        )}

        {/* Content Area panel */}
        <main className="flex-1 overflow-y-auto p-8 bg-white">
          <div className="max-w-7xl mx-auto space-y-8">
            
            {/* View Renderers conditional switcher */}
            {activeTab === 'dashboard' && (
              <div className="space-y-8 animate-fade-in">
                {/* Intro Hero Board Banner */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-slate-900 relative overflow-hidden">
                  <div className="max-w-3xl space-y-4 relative z-10">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-900" />
                      <span className="text-[10px] font-bold font-mono text-slate-500 uppercase tracking-widest">
                        Архитектура & План разработки
                      </span>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-slate-900">
                      CRM-Конструктор взыскания задолженностей «Soft Collection»
                    </h2>
                    <p className="text-slate-500 text-xs md:text-sm leading-relaxed">
                      Интерактивная доска технического проектирования и планирования. Данный портал визуализирует базы данных, REST API спецификацию NestJS, сметные затраты на разработку и предоставляет функциональный симулятор CRM в чистом минималистичном дизайне.
                    </p>
                  </div>
                </div>

                {/* Score Stats Summary boxes */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-lg border border-slate-200">
                    <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest block font-mono">Масштаб спринтов</span>
                    <span className="text-lg font-medium text-slate-900 block mt-1.5">7 Спринтов (S0-S6)</span>
                    <span className="text-[10px] text-slate-400 mt-1 block font-mono">11 недель итого</span>
                  </div>
                  <div className="bg-white p-5 rounded-lg border border-slate-200">
                    <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest block font-mono">Модель БД</span>
                    <span className="text-lg font-medium text-slate-900 block mt-1.5">8 Таблиц в Prisma</span>
                    <span className="text-[10px] text-slate-400 mt-1 block font-mono">Индексы PostgreSQL</span>
                  </div>
                  <div className="bg-white p-5 rounded-lg border border-slate-200">
                    <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest block font-mono">Эндпоинты REST</span>
                    <span className="text-lg font-medium text-slate-900 block mt-1.5">29 API контроллеров</span>
                    <span className="text-[10px] text-slate-400 mt-1 block font-mono">Гварды NestJS RBAC</span>
                  </div>
                  <div className="bg-slate-900 p-5 rounded-lg border border-slate-900 text-white">
                    <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest block font-mono">Целевой Стек MVP</span>
                    <span className="text-xs font-semibold text-slate-250 block mt-2.5 truncate">
                      NestJS + NextJS + PostgreSQL
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono mt-1 block uppercase font-bold tracking-wider">
                      Full-Stack Ready
                    </span>
                  </div>
                </div>

                {/* Splitting overview grid info blocks */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left block: Sprint 0 checklist */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
                    <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                      <span className="w-2 h-2 rounded-full bg-slate-900"></span> Инициализация (Sprint 0) — Завершено 100%
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      Все подготовительные этапы по настройке инфраструктуры CRM выполнены. Локальная база данных, типы данных, линтеры и пайплайны развертывания настроены успешно.
                    </p>

                    <div className="space-y-2.5">
                      {sprints[0].tasks.map((task, idx) => (
                        <div key={idx} className="flex gap-2.5 items-start">
                          <input
                            type="checkbox"
                            checked
                            readOnly
                            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-slate-900 accent-slate-900 cursor-not-allowed"
                          />
                          <span className="text-xs text-slate-400 line-through">
                            {task}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right block: Architecture highlights */}
                  <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
                    <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                      <span className="w-2 h-2 rounded-full bg-slate-400 animate-pulse"></span> Sprint 1 (Текущий) — В разработке 40%
                    </h3>
                    <p className="text-xs text-slate-400 font-mono">
                      Старт: 2026-05-27 | Длительность: 1 неделя
                    </p>

                    <div className="space-y-3 pt-2">
                      {sprints[1].tasks.map((task, idx) => {
                        const isChecked = idx < 3; // Mock first 3 as checked since 40% progress
                        return (
                          <div key={idx} className="flex gap-2.5 items-start">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              readOnly
                              className={`mt-0.5 h-3.5 w-3.5 rounded border-slate-300 cursor-not-allowed ${
                                isChecked ? 'text-slate-900 accent-slate-900' : 'text-slate-300'
                              }`}
                            />
                            <span className={`text-xs ${isChecked ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                              {task}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Dynamic Modules visual tags card */}
                <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Интерактивные разделы планирования
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="p-5 border border-slate-200 rounded-lg space-y-2.5 hover:border-slate-400 transition-all cursor-pointer" onClick={() => setActiveTab('gantt')}>
                      <span className="font-semibold text-xs text-slate-900 uppercase tracking-wider block">📅 Календарь спринтов</span>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-sans">Моделирование сдвигов дедлайнов, настройка длительности спринтов и чек-листы выполнения задач на воронке.</p>
                      <span className="text-[10px] text-slate-900 font-bold tracking-wider uppercase inline-flex items-center gap-0.5 mt-1">Перейти <ChevronRight size={12} /></span>
                    </div>

                    <div className="p-5 border border-slate-200 rounded-lg space-y-2.5 hover:border-slate-400 transition-all cursor-pointer" onClick={() => setActiveTab('database')}>
                      <span className="font-semibold text-xs text-slate-900 uppercase tracking-wider block">🗄️ Схема БД (ERD)</span>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-sans">Просмотр полей таблиц, типов данных в PostgreSQL, увязок реляционными внешними ключами и Prisma кода.</p>
                      <span className="text-[10px] text-slate-900 font-bold tracking-wider uppercase inline-flex items-center gap-0.5 mt-1">Перейти <ChevronRight size={12} /></span>
                    </div>

                    <div className="p-5 border border-slate-200 rounded-lg space-y-2.5 hover:border-slate-400 transition-all cursor-pointer" onClick={() => setActiveTab('ai')}>
                      <span className="font-semibold text-xs text-slate-900 uppercase tracking-wider block">🤖 ИИ-Проектировщик (Gemini)</span>
                      <p className="text-[11px] text-slate-500 leading-relaxed font-sans">Интеллектуальный помощник для автоматической генерации DTO валидаторов, SQL запросов и NestJS сервисов.</p>
                      <span className="text-[10px] text-slate-900 font-bold tracking-wider uppercase inline-flex items-center gap-0.5 mt-1">Перейти <ChevronRight size={12} /></span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'gantt' && (
              <div className="space-y-4 animate-fade-in">
                <GanttChart sprints={sprints} onSprintUpdate={handleSprintUpdate} startDate={projectStartDate} />
              </div>
            )}

            {activeTab === 'database' && (
              <div className="space-y-4 animate-fade-in">
                <SchemaVisualizer tables={SCHEMA_TABLES} />
              </div>
            )}

            {activeTab === 'calculator' && (
              <div className="space-y-4 animate-fade-in">
                <BudgetCalculator sprints={sprints} />
              </div>
            )}

            {activeTab === 'api' && (
              <div className="space-y-4 animate-fade-in">
                <ApiNavigator modules={MODULES_DATA} />
              </div>
            )}

            {activeTab === 'simulator' && (
              <div className="space-y-4 animate-fade-in">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2 mb-4">
                  <span className="font-mono text-[9px] font-bold text-emerald-500 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full uppercase">
                    Interactive Live Sandbox
                  </span>
                  <h3 className="text-md font-bold text-slate-800">Симулятор рабочего стола взыскателя</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Ниже представлена живая интерактивная симуляция клиентской доски взыскателя. Вы можете протестировать UX работы диспетчера: осуществлять полнотекстовый поиск по реестру, фиксировать звонки, выбирать результаты касаний и менять этапы на Kanban-доске.
                  </p>
                </div>
                <CollectorSimulator />
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="space-y-4 animate-fade-in">
                <GeminiArchitect />
              </div>
            )}

          </div>
        </main>
      </div>
    </div>
  );
}
