export type TrainingDirection = "sales" | "interview";
export type TrainingSource = "web" | "telegram";
export type DifficultyLevel = "junior" | "middle" | "senior" | "lead";

export type SalesMethodologyCode =
  | "PAS"
  | "AIDA"
  | "BAB"
  | "4P"
  | "4U"
  | "FAB"
  | "ACCA"
  | "PASTOR"
  | "QUEST"
  | "SLAP"
  | "STAR"
  | "HSO";

export type SalesFormat =
  | "client_simulation"
  | "objection_handling"
  | "sales_copy"
  | "product_pitch";

export type ClientPersona =
  | "skeptical"
  | "aggressive"
  | "hesitant"
  | "interested";

export type InterviewFormat =
  | "open_question"
  | "mcq"
  | "live_interview"
  | "practical_case"
  | "bug_fix";

export interface QuestionPayload {
  kind: "open" | "mcq" | "case" | "bug_fix" | "simulation";
  title?: string;
  context?: string;
  options?: string[];
  correctIndex?: number;
  optionExplanations?: string[];
  flawedCodeOrSolution?: string;
  expectedBugsCount?: number;
}

export interface MethodologyStepCheck {
  step: string;
  passed: boolean;
  comment: string;
}

export interface TurnEvaluation {
  score: number;
  subscores: {
    methodologyOrAccuracy: number;
    argumentation: number;
    structure: number;
    communication: number;
  };
  argumentation: string;
  methodologyChecklist: MethodologyStepCheck[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  improvedAnswer: string;
  weakTopicKey?: string;
  weakTopicLabel?: string;
}

export interface TrainingMessageDTO {
  id: string;
  sessionId: string;
  role: "assistant" | "user";
  content: string;
  questionPayload: QuestionPayload | null;
  evaluation: TurnEvaluation | null;
  usedHint: boolean;
  inputMode: "text" | "voice" | "choice";
  createdAt: string;
}

export interface SessionSummaryDTO {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  adaptiveNote?: string;
  verdict: string;
}

export interface TrainingSessionDTO {
  id: string;
  source: TrainingSource;
  direction: TrainingDirection;
  format: string;
  methodology: SalesMethodologyCode | null;
  businessSphere: string | null;
  clientPersona: ClientPersona | null;
  domain: string | null;
  specialization: string | null;
  vacancyText: string | null;
  difficulty: DifficultyLevel;
  isAdaptive: boolean;
  isExamMode: boolean;
  examDurationSec: number | null;
  examStartedAt: string | null;
  status: "active" | "completed";
  currentQuestionIndex: number;
  totalScore: number | null;
  summary: SessionSummaryDTO | null;
  createdAt: string;
  completedAt: string | null;
}

export interface CustomScenarioDTO {
  id: string;
  direction: TrainingDirection;
  title: string;
  methodology: SalesMethodologyCode | null;
  businessSphere: string | null;
  productDescription: string | null;
  targetAudience: string | null;
  clientPersona: ClientPersona | null;
  specialization: string | null;
  vacancyText: string | null;
  difficulty: DifficultyLevel;
  createdAt: string;
}

export interface MistakeItemDTO {
  id: string;
  sessionId: string;
  direction: TrainingDirection;
  topicKey: string;
  topicLabel: string;
  mistakeSummary: string;
  recommendation: string;
  score: number;
  status: "open" | "resolved";
  createdAt: string;
  resolvedAt: string | null;
}

export interface LearningPlanModule {
  id: string;
  title: string;
  description: string;
  direction: TrainingDirection;
  methodology?: SalesMethodologyCode;
  domain?: string;
  format: string;
  completed: boolean;
  priority: "high" | "medium" | "low";
}

export interface LearningPlanDTO {
  id: string;
  title: string;
  goal: string;
  direction: string;
  modules: LearningPlanModule[];
  createdAt: string;
  updatedAt: string;
}

export interface ResumeInviteDTO {
  id: string;
  shortCode: string;
  jobTitle: string;
  matchPercent: number;
  missingSkills: string[];
  vacancyDescription: string;
  candidateName: string | null;
  usageCount: number;
  createdAt: string;
  expiresAt: string;
}
