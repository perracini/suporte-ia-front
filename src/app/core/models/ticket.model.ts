export type TicketType = 'BUG' | 'FEATURE' | 'QUESTION';

export type TicketStatus =
  | 'OPEN'
  | 'IN_TRIAGE'
  | 'IN_PROGRESS'
  | 'WAITING_CUSTOMER'
  | 'RESOLVED'
  | 'CLOSED';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type Severity = 'TRIVIAL' | 'MINOR' | 'MAJOR' | 'BLOCKER';

export type QuestionCategory = 'BILLING' | 'USAGE' | 'ACCOUNT' | 'OTHER';

export interface AiAnalysisResponse {
  suggestedCategory: string;
  suggestedPriority: Priority;
  draftReply: string;
  confidence: number;
  modelName: string;
  fallback: boolean;
  createdAt: string;
}

export interface TicketResponse {
  id: string;
  type: TicketType;
  title: string;
  description: string;
  status: TicketStatus;
  priority: Priority | null;
  createdBy: string;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
  aiAnalysis: AiAnalysisResponse | null;
}

export interface CreateBugRequest {
  title: string;
  description: string;
  stepsToReproduce?: string;
  affectedVersion?: string;
  severity: Severity;
}

export interface CreateFeatureRequest {
  title: string;
  description: string;
  businessValue?: string;
  targetVersion?: string;
}

export interface CreateQuestionRequest {
  title: string;
  description: string;
  category: QuestionCategory;
}

export interface UpdateStatusRequest {
  status: TicketStatus;
}

export interface TicketFilter {
  status?: TicketStatus;
  priority?: Priority;
  type?: TicketType;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
