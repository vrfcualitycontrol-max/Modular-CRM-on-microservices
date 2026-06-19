/**
 * shared/types/events.ts
 *
 * Типы всех NATS-событий, которыми обмениваются микросервисы.
 * Каждый сервис должен импортировать нужные типы из этого файла.
 *
 * Соглашения именования событий: <domain>.<action>
 * Пример: 'debtor.created', 'ptp.broken', 'task.overdue'
 */

// ─── AUTH EVENTS ──────────────────────────────────────────────────────────────

export interface UserLoggedInEvent {
  userId: string;
  email: string;
  role: string;
  loginAt: string; // ISO string
  ipAddress?: string;
}

// ─── USER EVENTS ──────────────────────────────────────────────────────────────

export interface UserUpdatedEvent {
  userId: string;
  changedFields: string[];
  updatedAt: string;
}

export interface UserDeactivatedEvent {
  userId: string;
  deactivatedBy: string;
  deactivatedAt: string;
}

// ─── DEBTOR EVENTS ────────────────────────────────────────────────────────────

export interface DebtorCreatedEvent {
  debtorId: string;
  firstName: string;
  lastName: string;
  middleName?: string;
  phone?: string;
  createdById: string;
  createdAt: string;
}

export interface DebtorUpdatedEvent {
  debtorId: string;
  changedFields: string[];
  updatedById: string;
  updatedAt: string;
}

// ─── CONTRACT EVENTS ──────────────────────────────────────────────────────────

export interface ContractCreatedEvent {
  contractId: string;
  contractNumber: string;
  debtorId: string;
  totalAmount: number;
  remainingAmount: number;
  assignedToId?: string;
  createdAt: string;
}

export interface ContractStatusChangedEvent {
  contractId: string;
  contractNumber: string;
  debtorId: string;
  oldStatus: string;
  newStatus: string;
  changedById: string;
  changedAt: string;
}

// ─── PIPELINE EVENTS ──────────────────────────────────────────────────────────

export interface PipelineMovedEvent {
  contractId: string;
  contractNumber: string;
  debtorId: string;
  fromStageId: string;
  fromStageName: string;
  toStageId: string;
  toStageName: string;
  movedById: string;
  assignedToId?: string;
  movedAt: string;
}

// ─── TASK EVENTS ──────────────────────────────────────────────────────────────

export interface TaskCreatedEvent {
  taskId: string;
  title: string;
  assignedToId: string;
  debtorId?: string;
  contractId?: string;
  dueDate: string;
  priority: string;
  type: string;
  createdAt: string;
}

export interface TaskOverdueEvent {
  taskId: string;
  title: string;
  assignedToId: string;
  debtorId?: string;
  contractId?: string;
  dueDate: string;
  overdueHours: number;
}

export interface TaskCompletedEvent {
  taskId: string;
  title: string;
  assignedToId: string;
  completedById: string;
  completedAt: string;
}

// ─── PTP EVENTS ───────────────────────────────────────────────────────────────

export interface PtpCreatedEvent {
  ptpId: string;
  contractId: string;
  debtorId: string;
  promisedAmount: number;
  promisedDate: string;
  createdById: string;
  createdAt: string;
}

export interface PtpBrokenEvent {
  ptpId: string;
  contractId: string;
  contractNumber: string;
  debtorId: string;
  collectorId: string; // createdById
  promisedAmount: number;
  promisedDate: string;
  brokenAt: string;
}

export interface PtpFulfilledEvent {
  ptpId: string;
  contractId: string;
  debtorId: string;
  promisedAmount: number;
  actualAmount: number;
  fulfilledAt: string;
}

// ─── PAYMENT EVENTS ───────────────────────────────────────────────────────────

export interface PaymentReceivedEvent {
  paymentId: string;
  contractId: string;
  debtorId: string;
  ptpId?: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  source: string;
  createdById: string;
}

// ─── INTERACTION EVENTS ───────────────────────────────────────────────────────

export interface InteractionCreatedEvent {
  interactionId: string;
  debtorId: string;
  contractId?: string;
  userId: string;
  type: string;
  direction?: string;
  heldAt: string;
}

// ─── NATS SUBJECT CONSTANTS ───────────────────────────────────────────────────

export const NATS_EVENTS = {
  // Auth
  USER_LOGGED_IN: 'user.logged_in',

  // Users
  USER_UPDATED: 'user.updated',
  USER_DEACTIVATED: 'user.deactivated',

  // Debtors
  DEBTOR_CREATED: 'debtor.created',
  DEBTOR_UPDATED: 'debtor.updated',

  // Contracts
  CONTRACT_CREATED: 'contract.created',
  CONTRACT_STATUS_CHANGED: 'contract.status_changed',

  // Pipeline
  PIPELINE_MOVED: 'pipeline.moved',

  // Tasks
  TASK_CREATED: 'task.created',
  TASK_OVERDUE: 'task.overdue',
  TASK_COMPLETED: 'task.completed',

  // PTP
  PTP_CREATED: 'ptp.created',
  PTP_BROKEN: 'ptp.broken',
  PTP_FULFILLED: 'ptp.fulfilled',

  // Payments
  PAYMENT_RECEIVED: 'payment.received',

  // Interactions
  INTERACTION_CREATED: 'interaction.created',
} as const;

export type NatsEventName = (typeof NATS_EVENTS)[keyof typeof NATS_EVENTS];
