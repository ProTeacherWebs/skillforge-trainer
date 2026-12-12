import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";
import type {
  LearningPlanModule,
  QuestionPayload,
  SessionSummaryDTO,
  TurnEvaluation,
} from "@/types/training";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  name: text("name").notNull(),
  isGuest: boolean("is_guest").default(false).notNull(),
  telegramId: text("telegram_id").unique(),
  telegramUsername: text("telegram_username"),
  linkCode: text("link_code"),
  linkCodeExpiresAt: timestamp("link_code_expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const authSessions = pgTable(
  "auth_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("auth_sessions_user_idx").on(t.userId)]
);

export const customScenarios = pgTable(
  "custom_scenarios",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    direction: text("direction").notNull(),
    title: text("title").notNull(),
    methodology: text("methodology"),
    businessSphere: text("business_sphere"),
    productDescription: text("product_description"),
    targetAudience: text("target_audience"),
    clientPersona: text("client_persona"),
    specialization: text("specialization"),
    vacancyText: text("vacancy_text"),
    difficulty: text("difficulty").default("middle").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("custom_scenarios_user_idx").on(t.userId)]
);

export const trainingSessions = pgTable(
  "training_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    source: text("source").default("web").notNull(),
    direction: text("direction").notNull(),
    format: text("format").notNull(),
    methodology: text("methodology"),
    businessSphere: text("business_sphere"),
    clientPersona: text("client_persona"),
    domain: text("domain"),
    specialization: text("specialization"),
    vacancyText: text("vacancy_text"),
    customScenarioId: uuid("custom_scenario_id"),
    resumeInviteId: uuid("resume_invite_id"),
    difficulty: text("difficulty").default("middle").notNull(),
    isAdaptive: boolean("is_adaptive").default(false).notNull(),
    isExamMode: boolean("is_exam_mode").default(false).notNull(),
    examDurationSec: integer("exam_duration_sec"),
    examStartedAt: timestamp("exam_started_at", { withTimezone: true }),
    status: text("status").default("active").notNull(),
    currentQuestionIndex: integer("current_question_index").default(1).notNull(),
    totalScore: integer("total_score"),
    summaryJson: jsonb("summary_json").$type<SessionSummaryDTO | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("training_sessions_user_idx").on(t.userId),
    index("training_sessions_created_idx").on(t.createdAt),
  ]
);

export const trainingMessages = pgTable(
  "training_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => trainingSessions.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    questionPayloadJson: jsonb("question_payload_json").$type<QuestionPayload | null>(),
    evaluationJson: jsonb("evaluation_json").$type<TurnEvaluation | null>(),
    usedHint: boolean("used_hint").default(false).notNull(),
    inputMode: text("input_mode").default("text").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("training_messages_session_idx").on(t.sessionId)]
);

export const mistakeItems = pgTable(
  "mistake_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => trainingSessions.id, { onDelete: "cascade" }),
    direction: text("direction").notNull(),
    topicKey: text("topic_key").notNull(),
    topicLabel: text("topic_label").notNull(),
    mistakeSummary: text("mistake_summary").notNull(),
    recommendation: text("recommendation").notNull(),
    score: integer("score").notNull(),
    status: text("status").default("open").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (t) => [index("mistake_items_user_idx").on(t.userId)]
);

export const learningPlans = pgTable(
  "learning_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    goal: text("goal").notNull(),
    direction: text("direction").notNull(),
    modulesJson: jsonb("modules_json").$type<LearningPlanModule[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("learning_plans_user_idx").on(t.userId)]
);

export const resumeInvites = pgTable("resume_invites", {
  id: uuid("id").defaultRandom().primaryKey(),
  shortCode: text("short_code").notNull().unique(),
  jobTitle: text("job_title").notNull(),
  matchPercent: integer("match_percent").notNull(),
  missingSkillsJson: jsonb("missing_skills_json").$type<string[]>().notNull(),
  vacancyDescription: text("vacancy_description").notNull(),
  candidateName: text("candidate_name"),
  usageCount: integer("usage_count").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const telegramStates = pgTable("telegram_states", {
  telegramId: text("telegram_id").primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  activeSessionId: uuid("active_session_id"),
  pendingAction: text("pending_action"),
  draftConfigJson: jsonb("draft_config_json").$type<Record<string, unknown> | null>(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
