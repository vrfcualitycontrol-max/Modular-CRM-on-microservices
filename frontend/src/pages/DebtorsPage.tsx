import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Filter, ChevronLeft, ChevronRight, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { useDebtors, useCreateDebtor } from '@/api/debtors';
import { formatPhone, formatCurrency, formatDate, formatRelativeTime } from '@/lib/utils';
import type { CreateDebtorDto, DebtorFilters } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogBody } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { SkeletonTable } from '@/components/ui/skeleton';
import { useDebounce } from '@/hooks/useDebounce';

const createSchema = z.object({
  lastName: z.string().min(1, 'Введите фамилию'),
  firstName: z.string().min(1, 'Введите имя'),
  middleName: z.string().optional(),
  phone: z.string().min(6, 'Введите телефон'),
  email: z.string().email('Некорректный email').optional().or(z.literal('')),
  passportSeries: z.string().optional(),
  passportNumber: z.string().optional(),
  birthDate: z.string().optional(),
  registrationAddress: z.string().optional(),
  actualAddress: z.string().optional(),
});

type CreateForm = z.infer<typeof createSchema>;

const PAGE_SIZE = 20;

export default function DebtorsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const debouncedSearch = useDebounce(search, 400);

  const filters: DebtorFilters = {
    search: debouncedSearch || undefined,
    page,
    limit: PAGE_SIZE,  // будет отправлен как pageSize в API слое
  };

  const { data, isLoading, isFetching } = useDebtors(filters);
  const createDebtor = useCreateDebtor();

  const { register, handleSubmit, formState: { errors }, reset } = useForm<CreateForm>({
    resolver: zodResolver(createSchema),
  });

  const onCreateSubmit = useCallback((dto: CreateForm) => {
    const cleaned: CreateDebtorDto = {
      lastName: dto.lastName,
      firstName: dto.firstName,
      middleName: dto.middleName || undefined,
      phone: dto.phone,
      email: dto.email || undefined,
      passportSeries: dto.passportSeries || undefined,
      passportNumber: dto.passportNumber || undefined,
      birthDate: dto.birthDate || undefined,
      registrationAddress: dto.registrationAddress || undefined,
      actualAddress: dto.actualAddress || undefined,
    };
    createDebtor.mutate(cleaned, {
      onSuccess: (debtor) => {
        toast.success('Должник добавлен');
        setCreateOpen(false);
        reset();
        navigate(`/debtors/${debtor.id}`);
      },
      onError: () => toast.error('Ошибка при создании должника'),
    });
  }, [createDebtor, navigate, reset]);

  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-[hsl(var(--fg))]">Должники</h1>
          <p className="text-sm text-[hsl(var(--fg-muted))] mt-0.5">
            {data ? `Всего: ${data.total}` : 'Загрузка…'}
          </p>
        </div>
        <Button id="add-debtor-btn" onClick={() => setCreateOpen(true)} className="gap-2 sm:w-auto w-full">
          <Plus className="h-4 w-4" />
          Добавить должника
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              id="debtors-search"
              placeholder="Поиск по ФИО, телефону, договору…"
              leftIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="flex-1"
            />
            <Button variant="outline" className="gap-2 sm:w-auto">
              <Filter className="h-4 w-4" />
              Фильтры
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table (desktop) */}
      <div className="hidden sm:block">
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6"><SkeletonTable rows={8} cols={6} /></div>
            ) : data?.data.length === 0 ? (
              <div className="py-16 text-center text-sm text-[hsl(var(--fg-muted))]">
                Должники не найдены. {search && 'Попробуйте изменить поисковый запрос.'}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ФИО / Телефон</TableHead>
                    <TableHead>Договор</TableHead>
                    <TableHead>Долг</TableHead>
                    <TableHead>Просрочка</TableHead>
                    <TableHead>Этап</TableHead>
                    <TableHead>Ответственный</TableHead>
                    <TableHead>Последний контакт</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.data.map((debtor) => {
                    const mainContract = debtor.contracts?.[0];
                    return (
                      <TableRow
                        key={debtor.id}
                        className="cursor-pointer"
                        onClick={() => navigate(`/debtors/${debtor.id}`)}
                      >
                        <TableCell>
                          <div>
                            <p className="font-medium text-[hsl(var(--fg))] text-sm">{debtor.fullName}</p>
                            <p className="text-xs text-[hsl(var(--fg-muted))] mt-0.5 flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {formatPhone(debtor.phone)}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-[hsl(var(--fg-muted))]">
                          {mainContract?.contractNumber ?? '—'}
                        </TableCell>
                        <TableCell>
                          {mainContract ? (
                            <span className="font-semibold text-sm text-[hsl(var(--fg))]">
                              {formatCurrency(mainContract.totalDebt)}
                            </span>
                          ) : '—'}
                        </TableCell>
                        <TableCell>
                          {mainContract ? (
                            <Badge
                              variant={
                                mainContract.daysOverdue === 0 ? 'success' :
                                mainContract.daysOverdue <= 30 ? 'warning' : 'danger'
                              }
                            >
                              {mainContract.daysOverdue === 0 ? 'Нет' : `${mainContract.daysOverdue} дн`}
                            </Badge>
                          ) : '—'}
                        </TableCell>
                        <TableCell>
                          {debtor.pipelineStage ? (
                            <Badge
                              variant="secondary"
                              style={{ borderColor: `${debtor.pipelineStage.color}40`, color: debtor.pipelineStage.color }}
                            >
                              {debtor.pipelineStage.name}
                            </Badge>
                          ) : <span className="text-[hsl(var(--fg-subtle))] text-xs">—</span>}
                        </TableCell>
                        <TableCell className="text-sm text-[hsl(var(--fg-muted))]">
                          {debtor.assignedUser?.fullName ?? '—'}
                        </TableCell>
                        <TableCell className="text-xs text-[hsl(var(--fg-muted))]">
                          {debtor.lastInteraction ? formatRelativeTime(debtor.lastInteraction) : '—'}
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

      {/* Card layout (mobile) */}
      <div className="sm:hidden space-y-3">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}><CardContent className="p-4"><div className="skeleton h-20 w-full rounded-lg" /></CardContent></Card>
          ))
        ) : data?.data.map((debtor) => {
          const mc = debtor.contracts?.[0];
          return (
            <Card
              key={debtor.id}
              className="cursor-pointer active:scale-[0.98] transition-transform"
              onClick={() => navigate(`/debtors/${debtor.id}`)}
            >
              <CardContent className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-[hsl(var(--fg))] text-sm leading-tight">{debtor.fullName}</p>
                  {mc && (
                    <Badge variant={mc.daysOverdue === 0 ? 'success' : mc.daysOverdue <= 30 ? 'warning' : 'danger'} className="shrink-0">
                      {mc.daysOverdue === 0 ? 'OK' : `${mc.daysOverdue}д`}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-[hsl(var(--fg-muted))]">{formatPhone(debtor.phone)}</p>
                {mc && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[hsl(var(--fg-muted))]">{mc.contractNumber}</span>
                    <span className="text-sm font-bold text-[hsl(var(--fg))]">{formatCurrency(mc.totalDebt)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-[hsl(var(--fg-muted))]">
            Страница {page} из {data.totalPages} (всего {data.total})
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || isFetching}
              id="debtors-prev"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              disabled={page === data.totalPages || isFetching}
              id="debtors-next"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Добавить должника</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onCreateSubmit)}>
            <DialogBody className="grid grid-cols-1 gap-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="new-lastName">Фамилия *</Label>
                  <Input id="new-lastName" placeholder="Иванов" error={errors.lastName?.message} {...register('lastName')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-firstName">Имя *</Label>
                  <Input id="new-firstName" placeholder="Иван" error={errors.firstName?.message} {...register('firstName')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-middleName">Отчество</Label>
                  <Input id="new-middleName" placeholder="Иванович" {...register('middleName')} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="new-phone">Телефон *</Label>
                  <Input id="new-phone" placeholder="+7 (999) 000-00-00" error={errors.phone?.message} {...register('phone')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-email">Email</Label>
                  <Input id="new-email" type="email" placeholder="ivanov@mail.ru" error={errors.email?.message} {...register('email')} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="new-passportSeries">Паспорт (серия)</Label>
                  <Input id="new-passportSeries" placeholder="1234" {...register('passportSeries')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-passportNumber">Паспорт (номер)</Label>
                  <Input id="new-passportNumber" placeholder="567890" {...register('passportNumber')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-birthDate">Дата рождения</Label>
                  <Input id="new-birthDate" type="date" {...register('birthDate')} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-registrationAddress">Адрес регистрации</Label>
                <Input id="new-registrationAddress" placeholder="г. Москва, ул. Ленина, д. 1" {...register('registrationAddress')} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-actualAddress">Фактический адрес</Label>
                <Input id="new-actualAddress" placeholder="г. Москва, ул. Ленина, д. 1" {...register('actualAddress')} />
              </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" loading={createDebtor.isPending}>
                Создать
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
