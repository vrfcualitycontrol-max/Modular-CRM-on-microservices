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
