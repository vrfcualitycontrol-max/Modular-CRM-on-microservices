import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, MapPin, Calendar, Edit, MessageSquare, CreditCard, CheckCircle2, XCircle, Clock, Plus } from 'lucide-react';
import { useDebtor, useDebtorContracts } from '@/api/debtors';
import { useDebtorInteractions, useCreateInteraction } from '@/api/interactions';
import { useDebtorPTPs, useCreatePTP } from '@/api/ptp';
import { formatPhone, formatCurrency, formatDate, formatDateTime, getInitials } from '@/lib/utils';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogBody } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import type { Contract, Interaction, PTP } from '@/types';

const INTERACTION_LABELS: Record<string, string> = {
  call_outbound: '📞 Исходящий звонок',
  call_inbound: '📲 Входящий звонок',
  sms: '💬 SMS',
  email: '📧 Email',
  meeting: '🤝 Встреча',
  letter: '📄 Письмо',
  whatsapp: '📱 WhatsApp',
};

const RESULT_LABELS: Record<string, { label: string; variant: 'success' | 'warning' | 'danger' | 'secondary' }> = {
  no_answer: { label: 'Не отвечает', variant: 'secondary' },
  answered: { label: 'Ответил', variant: 'success' },
  promised_to_pay: { label: 'Обещал оплатить', variant: 'success' },
  refused: { label: 'Отказался', variant: 'danger' },
  wrong_number: { label: 'Неверный номер', variant: 'danger' },
  busy: { label: 'Занято', variant: 'warning' },
  partial_payment: { label: 'Частичная оплата', variant: 'warning' },
  full_payment: { label: 'Полная оплата', variant: 'success' },
  callback_requested: { label: 'Просит перезвонить', variant: 'warning' },
  other: { label: 'Прочее', variant: 'secondary' },
};

const PTP_STATUS: Record<string, { label: string; icon: React.ElementType; variant: 'success' | 'warning' | 'danger' | 'secondary' }> = {
  pending: { label: 'Ожидается', icon: Clock, variant: 'warning' },
  kept: { label: 'Выполнен', icon: CheckCircle2, variant: 'success' },
  broken: { label: 'Нарушен', icon: XCircle, variant: 'danger' },
  partial: { label: 'Частично', icon: Clock, variant: 'warning' },
};

export default function DebtorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: debtor, isLoading } = useDebtor(id!);
  const { data: contracts } = useDebtorContracts(id!);
  const { data: interactions } = useDebtorInteractions(id!);
  const { data: ptps } = useDebtorPTPs(id!);

  const [logContactOpen, setLogContactOpen] = useState(false);
  const [logPtpOpen, setLogPtpOpen] = useState(false);

  const createInteraction = useCreateInteraction(id!);
  const createPTP = useCreatePTP();

  const handleContactSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const type = fd.get('type') as string;
    const result = fd.get('result') as string;
    const notes = fd.get('notes') as string;

    createInteraction.mutate(
      { type, result, notes: notes || undefined },
      {
        onSuccess: () => {
          toast.success('Контакт успешно записан');
          setLogContactOpen(false);
        },
        onError: () => toast.error('Не удалось записать контакт'),
      }
    );
  };

  const handlePtpSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const contractId = fd.get('contractId') as string;
    const amount = Number(fd.get('amount'));
    const date = fd.get('date') as string;
    const notes = fd.get('notes') as string;

    if (!contractId) {
      toast.error('Выберите договор');
      return;
    }

    createPTP.mutate(
      {
        debtorId: id!,
        contractId,
        promisedAmount: amount,
        promisedDate: new Date(date).toISOString(),
        notes: notes || undefined,
      },
      {
        onSuccess: () => {
          toast.success('Обещание платежа успешно зафиксировано');
          setLogPtpOpen(false);
        },
        onError: () => toast.error('Не удалось создать PTP'),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!debtor) {
    return (
      <div className="p-6 text-center">
        <p className="text-[hsl(var(--fg-muted))]">Должник не найден</p>
        <Link to="/debtors"><Button variant="outline" className="mt-4">← К списку</Button></Link>
      </div>
    );
  }

  const totalDebt = contracts?.reduce((s, c) => s + c.totalDebt, 0) ?? 0;
  const maxOverdue = contracts?.reduce((m, c) => Math.max(m, c.daysOverdue), 0) ?? 0;

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <Link
          to="/debtors"
          className="flex items-center gap-1.5 text-sm text-[hsl(var(--fg-muted))] hover:text-[hsl(var(--fg))] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Должники
        </Link>
        <span className="text-[hsl(var(--fg-subtle))]">/</span>
        <span className="text-sm font-medium text-[hsl(var(--fg))] truncate max-w-48">{debtor.fullName}</span>
      </div>

      {/* Hero card */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row gap-6">
            {/* Avatar + name */}
            <div className="flex items-start gap-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="text-xl">{getInitials(debtor.fullName)}</AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-xl font-bold text-[hsl(var(--fg))]">{debtor.fullName}</h1>
                <div className="flex flex-wrap gap-2 mt-2">
                  {debtor.phone && (
                    <a href={`tel:${debtor.phone}`} className="flex items-center gap-1 text-sm text-[hsl(var(--primary))] hover:underline">
                      <Phone className="h-3.5 w-3.5" />{formatPhone(debtor.phone)}
                    </a>
                  )}
                  {debtor.email && (
                    <a href={`mailto:${debtor.email}`} className="flex items-center gap-1 text-sm text-[hsl(var(--fg-muted))] hover:text-[hsl(var(--primary))]">
                      <Mail className="h-3.5 w-3.5" />{debtor.email}
                    </a>
                  )}
                </div>
                {debtor.address && (
                  <p className="flex items-center gap-1 text-xs text-[hsl(var(--fg-muted))] mt-1">
                    <MapPin className="h-3.5 w-3.5" />{debtor.address}
                  </p>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="flex flex-wrap gap-4 sm:ml-auto">
              <div className="text-center">
                <p className="text-2xl font-bold text-[hsl(var(--fg))]">{formatCurrency(totalDebt)}</p>
                <p className="text-xs text-[hsl(var(--fg-muted))]">Общий долг</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-[hsl(var(--fg))]">{contracts?.length ?? 0}</p>
                <p className="text-xs text-[hsl(var(--fg-muted))]">Договоров</p>
              </div>
              <div className="text-center">
                <p className={`text-2xl font-bold ${maxOverdue > 30 ? 'text-[hsl(var(--danger))]' : maxOverdue > 0 ? 'text-[hsl(var(--warning))]' : 'text-[hsl(var(--success))]'}`}>
                  {maxOverdue > 0 ? `${maxOverdue}д` : '—'}
                </p>
                <p className="text-xs text-[hsl(var(--fg-muted))]">Просрочка</p>
              </div>
            </div>
          </div>

          {debtor.assignedUser && (
            <div className="mt-4 pt-4 border-t border-[hsl(var(--border))] flex items-center gap-2">
              <span className="text-xs text-[hsl(var(--fg-muted))]">Ответственный:</span>
              <Avatar className="h-5 w-5">
                <AvatarFallback className="text-[10px]">{getInitials(debtor.assignedUser.fullName)}</AvatarFallback>
              </Avatar>
              <span className="text-xs font-medium text-[hsl(var(--fg))]">{debtor.assignedUser.fullName}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="profile">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="profile">Профиль</TabsTrigger>
          <TabsTrigger value="contracts">
            Договоры {contracts ? `(${contracts.length})` : ''}
          </TabsTrigger>
          <TabsTrigger value="ptp">
            PTP {ptps ? `(${ptps.length})` : ''}
          </TabsTrigger>
          <TabsTrigger value="history">
            История {interactions ? `(${interactions.length})` : ''}
          </TabsTrigger>
        </TabsList>

        {/* Profile tab */}
        <TabsContent value="profile">
          <Card>
            <CardHeader><CardTitle>Персональные данные</CardTitle></CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'Телефон', value: debtor.phone ? formatPhone(debtor.phone) : null },
                  { label: 'Телефон 2', value: debtor.phone2 ? formatPhone(debtor.phone2) : null },
                  { label: 'Email', value: debtor.email },
                  { label: 'Дата рождения', value: debtor.birthDate ? formatDate(debtor.birthDate) : null },
                  { label: 'Адрес', value: debtor.address },
                  { label: 'ИНН', value: debtor.inn },
                  { label: 'Паспорт серия/номер', value: debtor.passportSeries && debtor.passportNumber ? `${debtor.passportSeries} ${debtor.passportNumber}` : null },
                  { label: 'Добавлен', value: formatDateTime(debtor.createdAt) },
                ].filter(({ value }) => !!value).map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-xs text-[hsl(var(--fg-muted))] font-medium uppercase tracking-wider">{label}</dt>
                    <dd className="text-sm text-[hsl(var(--fg))] mt-0.5">{value}</dd>
                  </div>
                ))}
              </dl>
              {debtor.notes && (
                <div className="mt-4 pt-4 border-t border-[hsl(var(--border))]">
                  <p className="text-xs text-[hsl(var(--fg-muted))] uppercase tracking-wider mb-2">Примечания</p>
                  <p className="text-sm text-[hsl(var(--fg))] leading-relaxed">{debtor.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Contracts tab */}
        <TabsContent value="contracts">
          <div className="space-y-4">
            {!contracts || contracts.length === 0 ? (
              <Card><CardContent className="py-10 text-center text-sm text-[hsl(var(--fg-muted))]">Договоров нет</CardContent></Card>
            ) : contracts.map((contract: Contract) => (
              <Card key={contract.id} className="card-hover">
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-4 w-4 text-[hsl(var(--primary))]" />
                        <span className="font-semibold text-sm text-[hsl(var(--fg))]">{contract.contractNumber}</span>
                        <Badge variant={contract.status === 'paid' ? 'success' : contract.status === 'active' ? 'info' : 'warning'}>
                          {contract.status === 'active' ? 'Активен' : contract.status === 'paid' ? 'Оплачен' : contract.status === 'partial' ? 'Частично' : contract.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-[hsl(var(--fg-muted))] mt-1 flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(contract.issueDate)} — {formatDate(contract.dueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-[hsl(var(--fg))]">{formatCurrency(contract.remainingDebt)}</p>
                      <p className="text-xs text-[hsl(var(--fg-muted))]">из {formatCurrency(contract.originalAmount)}</p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                    <div className="bg-[hsl(var(--bg-secondary))] rounded-lg p-2.5">
                      <p className="text-xs text-[hsl(var(--fg-muted))]">Оплачено</p>
                      <p className="text-sm font-semibold text-[hsl(var(--success-fg))]">{formatCurrency(contract.paidAmount)}</p>
                    </div>
                    <div className="bg-[hsl(var(--bg-secondary))] rounded-lg p-2.5">
                      <p className="text-xs text-[hsl(var(--fg-muted))]">Штрафы</p>
                      <p className="text-sm font-semibold text-[hsl(var(--warning-fg))]">{formatCurrency(contract.penaltyAmount)}</p>
                    </div>
                    <div className="bg-[hsl(var(--bg-secondary))] rounded-lg p-2.5">
                      <p className="text-xs text-[hsl(var(--fg-muted))]">Просрочка</p>
                      <p className={`text-sm font-semibold ${contract.daysOverdue > 0 ? 'text-[hsl(var(--danger-fg))]' : 'text-[hsl(var(--success-fg))]'}`}>
                        {contract.daysOverdue > 0 ? `${contract.daysOverdue} дн` : 'Нет'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* PTP tab */}
        <TabsContent value="ptp" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold text-[hsl(var(--fg-muted))]">Активные обещания платежа</h3>
            <Button size="sm" onClick={() => setLogPtpOpen(true)} className="gap-1.5" id="log-ptp-btn">
              <Plus className="h-4 w-4" /> Добавить PTP
            </Button>
          </div>
          <div className="space-y-3">
            {!ptps || ptps.length === 0 ? (
              <Card><CardContent className="py-10 text-center text-sm text-[hsl(var(--fg-muted))]">Обещаний оплаты нет</CardContent></Card>
            ) : ptps.map((ptp: PTP) => {
              const status = PTP_STATUS[ptp.status];
              const StatusIcon = status.icon;
              return (
                <Card key={ptp.id}>
                  <CardContent className="p-4 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <StatusIcon className={`h-5 w-5 shrink-0 ${ptp.status === 'kept' ? 'text-[hsl(var(--success))]' : ptp.status === 'broken' ? 'text-[hsl(var(--danger))]' : 'text-[hsl(var(--warning))]'}`} />
                      <div>
                        <p className="text-sm font-semibold text-[hsl(var(--fg))]">
                          {formatCurrency(ptp.promisedAmount)} к {formatDate(ptp.promisedDate)}
                        </p>
                        <p className="text-xs text-[hsl(var(--fg-muted))]">Агент: {ptp.agent?.fullName}</p>
                        {ptp.notes && <p className="text-xs text-[hsl(var(--fg-subtle))] mt-0.5">{ptp.notes}</p>}
                      </div>
                    </div>
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        {/* History tab */}
        <TabsContent value="history" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-semibold text-[hsl(var(--fg-muted))]">История взаимодействий</h3>
            <Button size="sm" onClick={() => setLogContactOpen(true)} className="gap-1.5" id="log-contact-btn">
              <Plus className="h-4 w-4" /> Зафиксировать контакт
            </Button>
          </div>
          <div className="space-y-3">
            {!interactions || interactions.length === 0 ? (
              <Card><CardContent className="py-10 text-center text-sm text-[hsl(var(--fg-muted))]">История взаимодействий пуста</CardContent></Card>
            ) : interactions.map((item: Interaction) => {
              const result = RESULT_LABELS[item.result] ?? { label: item.result, variant: 'secondary' as const };
              return (
                <Card key={item.id}>
                  <CardContent className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-[hsl(var(--bg-tertiary))] flex items-center justify-center text-base">
                          {INTERACTION_LABELS[item.type]?.split(' ')[0] ?? '📋'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-[hsl(var(--fg))]">
                            {INTERACTION_LABELS[item.type] ?? item.type}
                          </p>
                          <p className="text-xs text-[hsl(var(--fg-muted))]">
                            {item.agent?.fullName} · {formatDateTime(item.createdAt)}
                          </p>
                        </div>
                      </div>
                      <Badge variant={result.variant}>{result.label}</Badge>
                    </div>
                    {item.notes && (
                      <p className="mt-2.5 ml-10 text-sm text-[hsl(var(--fg-muted))] leading-relaxed border-l-2 border-[hsl(var(--border))] pl-3">
                        {item.notes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Log Contact Dialog */}
      <Dialog open={logContactOpen} onOpenChange={setLogContactOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Зафиксировать контакт</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleContactSubmit}>
            <DialogBody className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="contact-type">Способ связи *</Label>
                <select
                  id="contact-type"
                  name="type"
                  required
                  className="w-full h-10 px-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))] text-[hsl(var(--fg))]"
                >
                  <option value="call_outbound">Исходящий звонок</option>
                  <option value="call_inbound">Входящий звонок</option>
                  <option value="sms">SMS</option>
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="meeting">Встреча</option>
                  <option value="letter">Письмо</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-result">Результат контакта *</Label>
                <select
                  id="contact-result"
                  name="result"
                  required
                  className="w-full h-10 px-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))] text-[hsl(var(--fg))]"
                >
                  <option value="no_answer">Не отвечает</option>
                  <option value="answered">Ответил</option>
                  <option value="promised_to_pay">Обещал оплатить</option>
                  <option value="refused">Отказался</option>
                  <option value="wrong_number">Неверный номер</option>
                  <option value="busy">Занято</option>
                  <option value="partial_payment">Частичная оплата</option>
                  <option value="full_payment">Полная оплата</option>
                  <option value="callback_requested">Просит перезвонить</option>
                  <option value="other">Прочее</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-notes">Примечания / Комментарий</Label>
                <Input
                  id="contact-notes"
                  name="notes"
                  placeholder="Опишите результат контакта подробно..."
                />
              </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLogContactOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" loading={createInteraction.isPending}>
                Записать
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add PTP Dialog */}
      <Dialog open={logPtpOpen} onOpenChange={setLogPtpOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Добавить обещание платежа (PTP)</DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePtpSubmit}>
            <DialogBody className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ptp-contract">Договор *</Label>
                <select
                  id="ptp-contract"
                  name="contractId"
                  required
                  className="w-full h-10 px-3 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--bg))] text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--primary))] text-[hsl(var(--fg))]"
                >
                  <option value="">Выберите договор...</option>
                  {contracts?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.contractNumber} (остаток: {formatCurrency(c.remainingDebt)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ptp-amount">Обещанная сумма *</Label>
                <Input
                  id="ptp-amount"
                  name="amount"
                  type="number"
                  required
                  placeholder="Например, 5000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ptp-date">Обещанная дата платежа *</Label>
                <Input
                  id="ptp-date"
                  name="date"
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ptp-notes">Примечания</Label>
                <Input
                  id="ptp-notes"
                  name="notes"
                  placeholder="Дополнительные примечания..."
                />
              </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setLogPtpOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" loading={createPTP.isPending}>
                Зафиксировать
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
