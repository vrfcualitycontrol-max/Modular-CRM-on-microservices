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
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type UserRole = 'admin' | 'supervisor' | 'collector' | 'viewer';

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
  fullName: string;
  phone: string;
  phone2?: string;
  email?: string;
  address?: string;
  inn?: string;
  birthDate?: string;
  notes?: string;
  assignedUserId?: string;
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

export type ContractStatus = 'new' | 'active' | 'paid' | 'partial' | 'written_off' | 'court';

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
  debtorId: string;
  debtor: Pick<Debtor, 'id' | 'fullName' | 'phone'>;
  stageId: string;
  stage?: PipelineStage;
  totalDebt: number;
  daysOverdue: number;
  assignedUserId?: string;
  assignedUser?: Pick<User, 'id' | 'fullName'>;
  lastInteraction?: string;
  nextAction?: string;
  nextActionDate?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface MoveCardDto {
  stageId: string;
  order: number;
}

// ---------- Task ----------
export interface Task {
  id: string;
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
  assignedUser?: Pick<User, 'id' | 'fullName'>;
  createdById: string;
  createdBy?: Pick<User, 'id' | 'fullName'>;
  comments?: TaskComment[];
  createdAt: string;
  updatedAt: string;
}

export type TaskType = 'call' | 'email' | 'sms' | 'meeting' | 'document' | 'other' | 'payment';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'OVERDUE' | 'overdue';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface TaskComment {
  id: string;
  taskId: string;
  text: string;
  authorId: string;
  author: Pick<User, 'id' | 'fullName'>;
  createdAt: string;
}

export interface CreateTaskDto {
  type: TaskType;
  description: string;
  priority: TaskPriority;
  dueDate: string;
  debtorId?: string;
  contractId?: string;
  assignedUserId?: string;
}

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedUserId?: string;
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

export type InteractionType = 'call_outbound' | 'call_inbound' | 'sms' | 'email' | 'meeting' | 'letter';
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
}

export interface ApiError {
  message: string;
  statusCode: number;
  error?: string;
}

// ---------- Legacy Mockup Types ----------
export interface Sprint {
  id: number;
  name: string;
  title: string;
  durationWeeks: number;
  priority: 'P0' | 'P1' | 'P2';
  description: string;
  tasks: string[];
  status: 'completed' | 'current' | 'upcoming';
  progress: number;
}

export interface FieldInfo {
  name: string;
  type: string;
  isId?: boolean;
  isPk?: boolean;
  isFk?: boolean;
  fkTable?: string;
  isNullable?: boolean;
  isUnique?: boolean;
  comment?: string;
}

export interface TableInfo {
  name: string;
  description: string;
  fields: FieldInfo[];
}

export interface EndpointInfo {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  description: string;
  requestBody?: string;
  responseBody?: string;
}

export interface ModuleInfo {
  id: string;
  name: string;
  icon: string;
  priority: 'P0' | 'P1' | 'P2';
  status: 'Required for MVP' | 'Nice to have for MVP' | 'Post-MVP';
  description: string;
  functionalities: string[];
  endpoints: EndpointInfo[];
  techStack: string[];
}

export interface ClientData {
  id: string;
  fullName: string;
  phone: string;
  contractNumber: string;
  debtAmount: number;
  remainingAmount: number;
  daysOverdue: number;
  stage: string;
  collector: string;
  lastInteraction?: string;
  lastInteractionDate?: string;
}

export interface KanbanStage {
  id: string;
  name: string;
  color: string;
  cards: ClientData[];
}
