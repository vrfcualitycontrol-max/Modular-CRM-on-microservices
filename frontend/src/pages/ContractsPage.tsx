import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ExternalLink } from 'lucide-react';
import { useContracts } from '@/api/debtors';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { SkeletonTable } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/useDebounce';
import type { ContractStatus } from '@/types';

const STATUS_OPTIONS: { value: ContractStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Все статусы' },
  { value: 'new', label: 'Новые' },
  { value: 'active', label: 'Активные' },
  { value: 'partial', label: 'Частичная оплата' },
  { value: 'paid', label: 'Оплачены' },
  { value: 'written_off', label: 'Списаны' },
  { value: 'court', label: 'Судебные' },
];

const STATUS_BADGE: Record<ContractStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'info' | 'secondary' }> = {
  new: { label: 'Новый', variant: 'info' },
  active: { label: 'Активен', variant: 'info' },
  partial: { label: 'Частично', variant: 'warning' },
  paid: { label: 'Оплачен', variant: 'success' },
  written_off: { label: 'Списан', variant: 'secondary' },
  court: { label: 'Судебный', variant: 'danger' },
  bankruptcy: { label: 'Банкротство', variant: 'danger' },
};

export default function ContractsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<string>('all');
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 400);

  const { data, isLoading } = useContracts({
    search: debouncedSearch || undefined,
    status: status === 'all' ? undefined : status,
    page,
    limit: 20,
  });

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[hsl(var(--fg))]">Договоры</h1>
          <p className="text-sm text-[hsl(var(--fg-muted))] mt-0.5">
            {data ? `Всего: ${data.total}` : 'Загрузка…'}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              id="contracts-search"
              placeholder="Поиск по номеру договора, ФИО…"
              leftIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="flex-1"
            />
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-44" id="contracts-status-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6"><SkeletonTable rows={8} cols={7} /></div>
          ) : data?.data.length === 0 ? (
            <div className="py-16 text-center text-sm text-[hsl(var(--fg-muted))]">
              Договоры не найдены
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Договор</TableHead>
                  <TableHead>Должник</TableHead>
                  <TableHead>Первоначальная сумма</TableHead>
                  <TableHead>Остаток долга</TableHead>
                  <TableHead>Оплачено</TableHead>
                  <TableHead>Просрочка</TableHead>
                  <TableHead>Статус</TableHead>
                  <TableHead>Дата</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.data.map((contract) => {
                  const st = STATUS_BADGE[contract.status];
                  return (
                    <TableRow
                      key={contract.id}
                      className="cursor-pointer"
                      onClick={() => contract.debtorId && navigate(`/debtors/${contract.debtorId}`)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-medium text-[hsl(var(--fg))]">
                            {contract.contractNumber}
                          </span>
                          <ExternalLink className="h-3 w-3 text-[hsl(var(--fg-subtle))]" />
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-[hsl(var(--fg))]">
                        {contract.debtor?.fullName ?? '—'}
                      </TableCell>
                      <TableCell className="text-sm">{formatCurrency(contract.originalAmount)}</TableCell>
                      <TableCell>
                        <span className="text-sm font-semibold text-[hsl(var(--fg))]">
                          {formatCurrency(contract.remainingDebt)}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-[hsl(var(--success-fg))]">
                        {formatCurrency(contract.paidAmount)}
                      </TableCell>
                      <TableCell>
                        {contract.daysOverdue > 0 ? (
                          <Badge variant={contract.daysOverdue <= 30 ? 'warning' : 'danger'}>
                            {contract.daysOverdue} дн
                          </Badge>
                        ) : (
                          <Badge variant="success">Нет</Badge>
                        )}
                      </TableCell>
                      <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                      <TableCell className="text-xs text-[hsl(var(--fg-muted))]">
                        {formatDate(contract.issueDate)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
