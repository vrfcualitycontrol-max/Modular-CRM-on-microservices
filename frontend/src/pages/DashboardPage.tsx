import React from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  Users,
  FileText,
  CalendarCheck,
  CheckSquare,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { formatCurrency, formatCurrencyFull, formatDate } from '@/lib/utils';
import { useKpiDashboard, useCollectionChart, useStageDistribution } from '@/api/analytics';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  trend?: number;
  icon: React.ElementType;
  color?: 'primary' | 'success' | 'warning' | 'danger';
}

function KpiCard({ label, value, sub, trend, icon: Icon, color = 'primary' }: KpiCardProps) {
  const colors = {
    primary: 'from-blue-500/10 to-indigo-500/10 text-blue-600 dark:text-blue-400',
    success: 'from-emerald-500/10 to-green-500/10 text-emerald-600 dark:text-emerald-400',
    warning: 'from-amber-500/10 to-orange-500/10 text-amber-600 dark:text-amber-400',
    danger: 'from-red-500/10 to-rose-500/10 text-red-600 dark:text-red-400',
  };

  return (
    <Card className="card-hover">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-[hsl(var(--fg-muted))]">
              {label}
            </p>
            <p className="text-2xl font-bold text-[hsl(var(--fg))] truncate">{value}</p>
            {sub && <p className="text-xs text-[hsl(var(--fg-muted))] truncate">{sub}</p>}
          </div>
          <div className={`h-11 w-11 rounded-xl bg-gradient-to-br ${colors[color]} flex items-center justify-center shrink-0`}>
            <Icon className="h-5 w-5" />
          </div>
        </div>
        {trend !== undefined && (
          <div className="mt-3 flex items-center gap-1.5 text-xs">
            {trend >= 0 ? (
              <TrendingUp className="h-3.5 w-3.5 text-[hsl(var(--success))]" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-[hsl(var(--danger))]" />
            )}
            <span className={trend >= 0 ? 'text-[hsl(var(--success-fg))]' : 'text-[hsl(var(--danger-fg))]'}>
              {trend >= 0 ? '+' : ''}{trend.toFixed(1)}%
            </span>
            <span className="text-[hsl(var(--fg-subtle))]">к пред. месяцу</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Custom Recharts tooltip
function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-[hsl(var(--card-bg))] border border-[hsl(var(--border))] rounded-lg px-3 py-2 shadow-lg text-sm">
      <p className="text-[hsl(var(--fg-muted))] text-xs mb-1">{label}</p>
      <p className="font-semibold text-[hsl(var(--fg))]">{formatCurrencyFull(payload[0].value)}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { data: kpi, isLoading: kpiLoading, isError: kpiError, refetch } = useKpiDashboard();
  const { data: chartData, isLoading: chartLoading, isError: chartError } = useCollectionChart({ period: 'month' });
  const { data: stageData, isLoading: stageLoading, isError: stageError } = useStageDistribution();

  const collectionDelta = kpi
    ? ((kpi.collectedThisMonth - kpi.collectedLastMonth) / (kpi.collectedLastMonth || 1)) * 100
    : 0;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Error Alert */}
      {(kpiError || chartError || stageError) && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-xl text-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <p>Не удалось загрузить некоторые виджеты дашборда. Проверьте соединение с сервером.</p>
          <Button variant="outline" size="sm" onClick={() => void refetch()} className="border-red-500/30 text-red-600 hover:bg-red-500/20 shrink-0">
            Обновить
          </Button>
        </div>
      )}
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[hsl(var(--fg))]">Дашборд</h1>
          <p className="text-sm text-[hsl(var(--fg-muted))] mt-0.5">
            {new Intl.DateTimeFormat('ru-RU', { dateStyle: 'full' }).format(new Date())}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          className="gap-2"
          id="dashboard-refresh-btn"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Обновить
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-5"><Skeleton className="h-20" /></CardContent></Card>
          ))
        ) : kpi ? (
          <>
            <KpiCard
              label="Общий долг"
              value={formatCurrency(kpi.totalDebt)}
              sub={`${kpi.activeContracts} активных договоров`}
              icon={FileText}
              color="primary"
            />
            <KpiCard
              label="Взыскано за месяц"
              value={formatCurrency(kpi.collectedThisMonth)}
              sub={`Эффективность ${kpi.collectionRate.toFixed(1)}%`}
              trend={collectionDelta}
              icon={TrendingUp}
              color="success"
            />
            <KpiCard
              label="Активные должники"
              value={kpi.activeDebtors}
              sub={`${kpi.newDebtorsThisMonth} новых за месяц`}
              icon={Users}
              color="warning"
            />
            <KpiCard
              label="PTP этого месяца"
              value={kpi.ptpThisMonth}
              sub={`${kpi.ptpKeptRate.toFixed(0)}% выполнения`}
              icon={CalendarCheck}
              color={kpi.ptpKeptRate >= 70 ? 'success' : 'danger'}
            />
          </>
        ) : (
          <div className="col-span-4 text-center text-sm text-[hsl(var(--fg-muted))] py-8">
            Нет данных. Проверьте подключение к API.
          </div>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Collection chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Динамика взысканий (30 дней)</CardTitle>
              {kpi && (
                <Badge variant="success">
                  {formatCurrency(kpi.collectedThisMonth)} / мес
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {chartLoading ? (
              <Skeleton className="h-56 w-full" />
            ) : chartData && chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={chartData} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                  <defs>
                    <linearGradient id="collectionGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(217 91% 60%)" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="hsl(217 91% 60%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: 'hsl(var(--fg-subtle))' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: string) => formatDate(v).slice(0, 5)}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: 'hsl(var(--fg-subtle))' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => formatCurrency(v)}
                    width={70}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(217 91% 60%)"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-56 flex items-center justify-center text-sm text-[hsl(var(--fg-muted))]">
                Нет данных за период
              </div>
            )}
          </CardContent>
        </Card>

        {/* Stage distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Распределение по этапам</CardTitle>
          </CardHeader>
          <CardContent>
            {stageLoading ? (
              <Skeleton className="h-56 w-full" />
            ) : stageData && stageData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={stageData} layout="vertical" margin={{ top: 0, right: 4, bottom: 0, left: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 10, fill: 'hsl(var(--fg-subtle))' }} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="stageName"
                    tick={{ fontSize: 10, fill: 'hsl(var(--fg-subtle))' }}
                    axisLine={false}
                    tickLine={false}
                    width={70}
                  />
                  <Tooltip
                    formatter={(v: any) => [v, 'Должников']}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card-bg))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} fill="hsl(217 91% 60%)" maxBarSize={20} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-56 flex items-center justify-center text-sm text-[hsl(var(--fg-muted))]">
                Нет данных
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { to: '/debtors', label: 'Должники', sub: 'Реестр и профили', icon: Users, color: 'bg-blue-500/10 text-blue-500' },
          { to: '/pipeline', label: 'Pipeline', sub: 'Kanban-доска', icon: CheckSquare, color: 'bg-indigo-500/10 text-indigo-500' },
          { to: '/tasks', label: 'Задачи', sub: kpi ? `${kpi.tasksToday} сегодня` : '–', icon: CalendarCheck, color: 'bg-amber-500/10 text-amber-500' },
          { to: '/analytics', label: 'Аналитика', sub: 'KPI и экспорт', icon: TrendingUp, color: 'bg-emerald-500/10 text-emerald-500' },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="group"
            id={`quick-${item.to.slice(1)}`}
          >
            <Card className="card-hover h-full">
              <CardContent className="p-4 flex flex-col gap-3">
                <div className={`h-9 w-9 rounded-lg ${item.color} flex items-center justify-center`}>
                  <item.icon className="h-4.5 w-4.5" size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[hsl(var(--fg))] group-hover:text-[hsl(var(--primary))] transition-colors">
                    {item.label}
                  </p>
                  <p className="text-xs text-[hsl(var(--fg-muted))]">{item.sub}</p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[hsl(var(--fg-subtle))] group-hover:text-[hsl(var(--primary))] group-hover:translate-x-0.5 transition-all mt-auto" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
