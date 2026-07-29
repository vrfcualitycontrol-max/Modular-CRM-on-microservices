import React, { useState } from 'react';
import { Download, RefreshCw, TrendingUp, Users, PhoneCall, Target } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { toast } from 'sonner';
import { useKpiDashboard, useCollectionChart, useStageDistribution, useInteractionStats, useExportReport } from '@/api/analytics';
import { formatCurrency, formatCurrencyFull, formatDate } from '@/lib/utils';
import type { AnalyticsFilters } from '@/api/analytics';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/store/authStore';

type Period = 'week' | 'month' | 'quarter';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'week', label: 'Неделя' },
  { value: 'month', label: 'Месяц' },
  { value: 'quarter', label: 'Квартал' },
];

const PIE_COLORS = ['#3B82F6', '#6366F1', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];

const INTERACTION_TYPE_LABELS: Record<string, string> = {
  call_outbound: 'Исход. звонок',
  call_inbound: 'Вход. звонок',
  sms: 'SMS',
  email: 'Email',
  meeting: 'Встреча',
  letter: 'Письмо',
};

export default function AnalyticsPage() {
  const { user } = useAuthStore();
  const [period, setPeriod] = useState<Period>('month');
  const filters: AnalyticsFilters = { period };

  const { data: kpi, isLoading: kpiLoading, refetch } = useKpiDashboard();
  const { data: chartData, isLoading: chartLoading } = useCollectionChart(filters);
  const { data: stageData } = useStageDistribution();
  const { data: interactionStats } = useInteractionStats(filters);
  const exportReport = useExportReport();

  if (user && (user.role === 'collector' || user.role === 'COLLECTOR')) {
    return (
      <div className="p-6 text-center">
        <p className="text-[hsl(var(--fg-muted))]">Аналитика доступна только для руководителей и администраторов.</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[hsl(var(--fg))]">Аналитика</h1>
          <p className="text-sm text-[hsl(var(--fg-muted))] mt-0.5">KPI, графики, экспорт данных</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Period selector */}
          <div className="flex items-center gap-1 bg-[hsl(var(--bg-tertiary))] p-1 rounded-lg">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={`px-3 py-1.5 text-sm rounded-md font-medium transition-all ${
                  period === p.value
                    ? 'bg-[hsl(var(--card-bg))] text-[hsl(var(--fg))] shadow-sm'
                    : 'text-[hsl(var(--fg-muted))] hover:text-[hsl(var(--fg))]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            id="export-report-btn"
            loading={exportReport.isPending}
            onClick={() => exportReport.mutate(filters, {
              onSuccess: () => toast.success('Отчёт скачан'),
              onError: () => toast.error('Ошибка экспорта'),
            })}
          >
            <Download className="h-3.5 w-3.5" />
            Экспорт Excel
          </Button>
          <Button variant="ghost" size="icon" onClick={() => void refetch()}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-5"><Skeleton className="h-16" /></CardContent></Card>
          ))
        ) : kpi ? (
          <>
            {[
              { icon: TrendingUp, label: 'Взыскано', value: formatCurrency(kpi.collectedThisMonth), sub: `Эффективность ${kpi.collectionRate.toFixed(1)}%`, color: 'text-[hsl(var(--success))] bg-[hsl(var(--success-bg))]' },
              { icon: Users, label: 'Активных должников', value: kpi.activeDebtors, sub: `+${kpi.newDebtorsThisMonth} за период`, color: 'text-[hsl(var(--primary))] bg-[hsl(var(--primary)/0.1)]' },
              { icon: Target, label: 'PTP выполнение', value: `${kpi.ptpKeptRate.toFixed(0)}%`, sub: `${kpi.ptpThisMonth} обещаний`, color: `${kpi.ptpKeptRate >= 70 ? 'text-[hsl(var(--success))] bg-[hsl(var(--success-bg))]' : 'text-[hsl(var(--warning))] bg-[hsl(var(--warning-bg))]'}` },
              { icon: PhoneCall, label: 'Контактов сегодня', value: kpi.interactionsToday, sub: `${kpi.tasksToday} задач сегодня`, color: 'text-[hsl(var(--info))] bg-[hsl(var(--info-bg))]' },
            ].map((item) => (
              <Card key={item.label} className="card-hover">
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className={`h-10 w-10 rounded-lg ${item.color} flex items-center justify-center shrink-0`}>
                      <item.icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-[hsl(var(--fg-muted))] uppercase tracking-wider font-semibold">{item.label}</p>
                      <p className="text-xl font-bold text-[hsl(var(--fg))] mt-0.5">{item.value}</p>
                      <p className="text-xs text-[hsl(var(--fg-subtle))] mt-0.5">{item.sub}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        ) : null}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Collection trend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Динамика взысканий</CardTitle>
          </CardHeader>
          <CardContent>
            {chartLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : chartData && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'hsl(var(--fg-subtle))' }} axisLine={false} tickLine={false}
                    tickFormatter={(v: string) => formatDate(v).slice(0, 5)} />
                  <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--fg-subtle))' }} axisLine={false} tickLine={false}
                    tickFormatter={(v: number) => formatCurrency(v)} width={75} />
                  <Tooltip formatter={(v: any) => [formatCurrencyFull(Number(v)), 'Взыскано']}
                    contentStyle={{ backgroundColor: 'hsl(var(--card-bg))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="value" stroke="#3B82F6" strokeWidth={2.5} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-sm text-[hsl(var(--fg-muted))]">Нет данных</div>
            )}
          </CardContent>
        </Card>

        {/* Interaction types pie */}
        <Card>
          <CardHeader><CardTitle className="text-base">Типы взаимодействий</CardTitle></CardHeader>
          <CardContent>
            {interactionStats && interactionStats.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={interactionStats.map(s => ({ name: INTERACTION_TYPE_LABELS[s.type] ?? s.type, value: s.count }))}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {interactionStats.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v: any, n: any) => [v, n]}
                      contentStyle={{ backgroundColor: 'hsl(var(--card-bg))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-2 space-y-1">
                  {interactionStats.slice(0, 4).map((s, i) => (
                    <div key={s.type} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <span className="text-[hsl(var(--fg-muted))]">{INTERACTION_TYPE_LABELS[s.type] ?? s.type}</span>
                      </div>
                      <span className="font-medium text-[hsl(var(--fg))]">{s.count}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-64 flex items-center justify-center text-sm text-[hsl(var(--fg-muted))]">Нет данных</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Stage distribution bar chart */}
      {stageData && stageData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Долг по этапам Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stageData.map(s => ({ name: s.stageName, debt: s.totalDebt, count: s.count }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--fg-subtle))' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: 'hsl(var(--fg-subtle))' }} axisLine={false} tickLine={false}
                  tickFormatter={(v: number) => formatCurrency(v)} width={80} />
                <Tooltip
                  formatter={(v: any, n: any) => [n === 'debt' ? formatCurrencyFull(Number(v)) : v, n === 'debt' ? 'Долг' : 'Должников']}
                  contentStyle={{ backgroundColor: 'hsl(var(--card-bg))', border: '1px solid hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="debt" name="Долг" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
