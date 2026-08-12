// ============================================================
// Доменные типы Soft Collection CRM
// ============================================================

// ---------- Auth ----------
export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type UserRole = 'ADMIN' | 'MANAGER' | 'COLLECTOR' | 'admin' | 'supervisor' | 'collector' | 'viewer';

// ---------- Debtor ----------
export interface Debtor {
  id: string;
  fullName: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  inn?: string;
  passportSeries?: string;
  passportNumber?: string;
  passportIssuedBy?: string;
  passportIssuedDate?: string;
  birthDate?: string;
  notes?: string;
  assignedUserId?: string;
  assignedUser?: User;
  contracts?: Contract[];
  createdAt: string;
  updatedAt: string;
}

export interface DebtorListItem {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  assignedUser?: Pick<User, 'id' | 'fullName'>;
  contracts: Array<{
    id: string;
    contractNumber: string;
    totalDebt: number;
    remainingDebt: number;
    daysOverdue: number;
    status: ContractStatus;
  }>;
  pipelineStage?: PipelineStage;
  lastInteraction?: string;
  createdAt: string;
}

export interface CreateDebtorDto {
  lastName: string;
  firstName: string;
  middleName?: string;
  phone: string;
  email?: string;
  passportSeries?: string;
  passportNumber?: string;
  birthDate?: string;
  registrationAddress?: string;
  actualAddress?: string;
}

export interface DebtorFilters {
  search?: string;
  assignedUserId?: string;
  stageId?: string;
  page?: number;
  limit?: number;
}

// ---------- Contract ----------
export interface Contract {
  id: string;
  contractNumber: string;
  debtorId: string;
  debtor?: Pick<Debtor, 'id' | 'fullName' | 'phone'>;
  originalAmount: number;
  totalDebt: number;
  remainingDebt: number;
  paidAmount: number;
  interestAmount: number;
  penaltyAmount: number;
  issueDate: string;
  dueDate: string;
  daysOverdue: number;
  status: ContractStatus;
  currency: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type ContractStatus = 'new' | 'active' | 'paid' | 'partial' | 'written_off' | 'court' | 'bankruptcy';

// ---------- Pipeline ----------
export interface PipelineStage {
  id: string;
  name: string;
  color: string;
  order: number;
  description?: string;
  cards?: PipelineCard[];
}

export interface PipelineCard {
  id: string;
  contractId: string;
  contractNumber?: string;
  debtorId: string;
  debtor: Pick<Debtor, 'id' | 'fullName' | 'phone'>;
  stageId: string;
  stage?: PipelineStage;
  totalDebt: number;
  daysOverdue: number;
  contractStatus?: string;
  assignedUserId?: string;
  assignedUser?: Pick<User, 'id' | 'fullName'>;
  lastInteraction?: string;
  nextAction?: string;
  nextActionDate?: string;
  order: number;
  movedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/** DTO для перемещения контракта на другую стадию. Согласован с PATCH /pipeline/move */
export interface MoveContractDto {
  contractId: string;
  targetStageId: string;
}

/** @deprecated Используйте MoveContractDto */
export interface MoveCardDto {
  stageId: string;
  order: number;
}

// ---------- Task ----------
export interface Task {
  id: string;
  title?: string;
  type: TaskType;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  completedAt?: string;
  debtorId?: string;
  debtor?: Pick<Debtor, 'id' | 'fullName'>;
  contractId?: string;
  assignedUserId?: string;
  assignedToId?: string;
  assignedUser?: Pick<User, 'id' | 'fullName'>;
  createdById?: string;
  createdBy?: Pick<User, 'id' | 'fullName'>;
  comments?: TaskComment[];
  createdAt: string;
  updatedAt: string;
}

export type TaskType = 'call' | 'email' | 'sms' | 'meeting' | 'document' | 'CALL' | 'EMAIL' | 'SMS' | 'MEETING' | 'DOCUMENT';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'OVERDUE' | 'overdue' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent' | 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface TaskComment {
  id: string;
  taskId: string;
  text: string;
  authorId: string;
  author: Pick<User, 'id' | 'fullName'>;
  createdAt: string;
}

export interface CreateTaskDto {
  title?: string;        // required by backend (mapped from description)
  type: TaskType;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  debtorId?: string;
  contractId?: string;
  assignedUserId?: string;
}

export interface TaskFilters {
  status?: TaskStatus | string;
  priority?: TaskPriority | string;
  assignedUserId?: string;
  assignedToId?: string;
  debtorId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

// ---------- Interaction ----------
export interface Interaction {
  id: string;
  debtorId: string;
  contractId?: string;
  type: InteractionType;
  result: InteractionResult;
  notes?: string;
  callDuration?: number;
  agentId: string;
  agent: Pick<User, 'id' | 'fullName'>;
  createdAt: string;
}

export type InteractionType = 'call_outbound' | 'call_inbound' | 'sms' | 'email' | 'meeting' | 'letter' | 'whatsapp';
export type InteractionResult =
  | 'no_answer'
  | 'answered'
  | 'promised_to_pay'
  | 'refused'
  | 'wrong_number'
  | 'busy'
  | 'callback_requested'
  | 'partial_payment'
  | 'full_payment'
  | 'other';

// ---------- PTP (Promise to Pay) ----------
export interface PTP {
  id: string;
  debtorId: string;
  contractId: string;
  contract?: Contract;
  promisedAmount: number;
  promisedDate: string;
  status: PTPStatus;
  notes?: string;
  agentId: string;
  agent: Pick<User, 'id' | 'fullName'>;
  createdAt: string;
}

export type PTPStatus = 'pending' | 'kept' | 'broken' | 'partial';

export interface CreatePTPDto {
  debtorId: string;
  contractId: string;
  promisedAmount: number;
  promisedDate: string;
  notes?: string;
}

// ---------- Analytics / KPI ----------
export interface KpiDashboard {
  totalDebt: number;
  collectedThisMonth: number;
  collectedLastMonth: number;
  collectionRate: number;
  activeDebtors: number;
  activeContracts: number;
  ptpThisMonth: number;
  ptpKeptRate: number;
  tasksToday: number;
  overdueTasksCount: number;
  newDebtorsThisMonth: number;
  interactionsToday: number;
}

export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

export interface StageDistribution {
  stageName: string;
  stageColor: string;
  count: number;
  totalDebt: number;
}

export interface InteractionStats {
  type: InteractionType;
  count: number;
  successRate: number;
}

// ---------- Notification ----------
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
}

export type NotificationType =
  | 'task_due'
  | 'ptp_due'
  | 'ptp_broken'
  | 'new_task_assigned'
  | 'debtor_assigned'
  | 'system';

// ---------- Pagination ----------
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  // Backend may wrap pagination in meta
  meta?: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

export interface Script {
  id: string;
  title: string;
  content: string;
  category: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
