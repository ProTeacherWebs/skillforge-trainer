import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  customScenarios,
  mistakeItems,
  trainingMessages,
  trainingSessions,
} from "@/db/schema";
import { generateStructuredJson } from "@/lib/ai/client";
import {
  buildHintSystemPrompt,
  buildOpeningSystemPrompt,
  buildRespondSystemPrompt,
  type SessionPromptContext,
} from "@/lib/ai/prompts";
import {
  hintResponseSchema,
  openingTaskSchema,
  turnEvaluationResponseSchema,
} from "@/lib/ai/schemas";
import { computeAdaptiveDifficulty } from "@/lib/adaptive";
import type {
  ClientPersona,
  DifficultyLevel,
  QuestionPayload,
  SalesMethodologyCode,
  SessionSummaryDTO,
  TrainingDirection,
  TrainingMessageDTO,
  TrainingSessionDTO,
  TrainingSource,
  TurnEvaluation,
} from "@/types/training";

export function serializeSession(
  row: typeof trainingSessions.$inferSelect
): TrainingSessionDTO {
  return {
    id: row.id,
    source: row.source as TrainingSource,
    direction: row.direction as TrainingDirection,
    format: row.format,
    methodology: (row.methodology as SalesMethodologyCode | null) ?? null,
    businessSphere: row.businessSphere,
    clientPersona: (row.clientPersona as ClientPersona | null) ?? null,
    domain: row.domain,
    specialization: row.specialization,
    vacancyText: row.vacancyText,
    difficulty: row.difficulty as DifficultyLevel,
    isAdaptive: row.isAdaptive,
    isExamMode: row.isExamMode,
    examDurationSec: row.examDurationSec,
    examStartedAt: row.examStartedAt ? row.examStartedAt.toISOString() : null,
    status: row.status as "active" | "completed",
    currentQuestionIndex: row.currentQuestionIndex,
    totalScore: row.totalScore,
    summary: row.summaryJson ?? null,
    createdAt: row.createdAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

export function serializeMessages(
  rows: (typeof trainingMessages.$inferSelect)[],
  maskEvaluations: boolean
): TrainingMessageDTO[] {
  return rows.map((m) => ({
    id: m.id,
    sessionId: m.sessionId,
    role: m.role as "assistant" | "user",
    content: m.content,
    questionPayload: m.questionPayloadJson ?? null,
    evaluation: maskEvaluations ? null : (m.evaluationJson ?? null),
    usedHint: m.usedHint,
    inputMode: m.inputMode as "text" | "voice" | "choice",
    createdAt: m.createdAt.toISOString(),
  }));
}

export interface StartSessionInput {
  userId: string;
  source?: TrainingSource;
  direction: TrainingDirection;
  format: string;
  methodology?: string | null;
  businessSphere?: string | null;
  clientPersona?: string | null;
  domain?: string | null;
  specialization?: string | null;
  vacancyText?: string | null;
  customScenarioId?: string | null;
  resumeInviteId?: string | null;
  difficulty?: DifficultyLevel;
  isAdaptive?: boolean;
  isExamMode?: boolean;
  examDurationSec?: number | null;
  focusSkills?: string[] | null;
}

export async function startTrainingSession(input: StartSessionInput) {
  const db = getDb();

  let scenarioContext: string | null = null;
  let methodology = input.methodology ?? null;
  let businessSphere = input.businessSphere ?? null;
  let clientPersona = input.clientPersona ?? null;
  let specialization = input.specialization ?? null;
  let vacancyText = input.vacancyText ?? null;
  let difficulty: DifficultyLevel = input.difficulty ?? "middle";

  if (input.customScenarioId) {
    const [sc] = await db
      .select()
      .from(customScenarios)
      .where(
        and(
          eq(customScenarios.id, input.customScenarioId),
          eq(customScenarios.userId, input.userId)
        )
      )
      .limit(1);

    if (sc) {
      methodology = methodology ?? sc.methodology;
      businessSphere = businessSphere ?? sc.businessSphere;
      clientPersona = clientPersona ?? sc.clientPersona;
      specialization = specialization ?? sc.specialization;
      vacancyText = vacancyText ?? sc.vacancyText;
      difficulty = (sc.difficulty as DifficultyLevel) || difficulty;
      scenarioContext = [
        `Название сценария: ${sc.title}`,
        sc.productDescription ? `Продукт/услуга: ${sc.productDescription}` : null,
        sc.targetAudience ? `Целевая аудитория: ${sc.targetAudience}` : null,
      ]
        .filter(Boolean)
        .join("\n");
    }
  }

  let adaptiveReason: string | undefined;
  if (input.isAdaptive) {
    const adaptive = await computeAdaptiveDifficulty({
      userId: input.userId,
      direction: input.direction,
      methodology,
    });
    difficulty = adaptive.difficulty;
    adaptiveReason = adaptive.reason;
  }

  const promptCtx: SessionPromptContext = {
    direction: input.direction,
    format: input.format,
    difficulty,
    methodology,
    businessSphere,
    clientPersona,
    domain: input.domain ?? null,
    specialization,
    vacancyText,
    customScenarioContext: scenarioContext,
    focusSkills: input.focusSkills ?? null,
  };

  const opening = await generateStructuredJson({
    systemPrompt: buildOpeningSystemPrompt(promptCtx),
    messages: [
      {
        role: "user",
        content: "Сформируй стартовое задание/вопрос для начала тренировки.",
      },
    ],
    schema: openingTaskSchema,
  });

  const examStartedAt = input.isExamMode ? new Date() : null;

  const [createdSession] = await db
    .insert(trainingSessions)
    .values({
      userId: input.userId,
      source: input.source ?? "web",
      direction: input.direction,
      format: input.format,
      methodology,
      businessSphere,
      clientPersona,
      domain: input.domain ?? null,
      specialization,
      vacancyText,
      customScenarioId: input.customScenarioId ?? null,
      resumeInviteId: input.resumeInviteId ?? null,
      difficulty,
      isAdaptive: Boolean(input.isAdaptive),
      isExamMode: Boolean(input.isExamMode),
      examDurationSec: input.isExamMode ? (input.examDurationSec ?? 900) : null,
      examStartedAt,
      status: "active",
      currentQuestionIndex: 1,
    })
    .returning();

  const [openingMessage] = await db
    .insert(trainingMessages)
    .values({
      sessionId: createdSession.id,
      role: "assistant",
      content: opening.content,
      questionPayloadJson: opening.questionPayload as QuestionPayload,
      inputMode: "text",
    })
    .returning();

  return {
    session: serializeSession(createdSession),
    messages: serializeMessages([openingMessage], false),
    adaptiveReason,
  };
}

export class SessionRuleError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function processUserResponse(params: {
  sessionId: string;
  userId: string;
  content: string;
  inputMode: "text" | "voice" | "choice";
  choiceIndex?: number;
}) {
  const db = getDb();
  const [session] = await db
    .select()
    .from(trainingSessions)
    .where(
      and(
        eq(trainingSessions.id, params.sessionId),
        eq(trainingSessions.userId, params.userId)
      )
    )
    .limit(1);

  if (!session) {
    throw new SessionRuleError("Сессия не найдена.", 404);
  }
  if (session.status !== "active") {
    throw new SessionRuleError("Сессия уже завершена.", 400);
  }

  if (
    session.isExamMode &&
    session.examStartedAt &&
    session.examDurationSec &&
    Date.now() >
      session.examStartedAt.getTime() + session.examDurationSec * 1000
  ) {
    await finishTrainingSession({
      sessionId: session.id,
      userId: params.userId,
    });
    throw new SessionRuleError(
      "Время экзамена истекло. Экзамен автоматически завершён.",
      400
    );
  }

  const existingMessages = await db
    .select()
    .from(trainingMessages)
    .where(eq(trainingMessages.sessionId, session.id))
    .orderBy(asc(trainingMessages.createdAt));

  const lastAssistant = [...existingMessages]
    .reverse()
    .find((m) => m.role === "assistant");

  let enrichedUserContent = params.content;
  if (
    params.inputMode === "choice" &&
    typeof params.choiceIndex === "number" &&
    lastAssistant?.questionPayloadJson?.options
  ) {
    const chosenText =
      lastAssistant.questionPayloadJson.options[params.choiceIndex] ??
      params.content;
    const correctIdx = lastAssistant.questionPayloadJson.correctIndex;
    enrichedUserContent = `Кандидат выбрал вариант #${params.choiceIndex + 1} («${chosenText}»). Правильный индекс в вопросе был #${typeof correctIdx === "number" ? correctIdx + 1 : "не задан"}.`;
  }

  const promptCtx: SessionPromptContext = {
    direction: session.direction as TrainingDirection,
    format: session.format,
    difficulty: session.difficulty,
    methodology: session.methodology,
    businessSphere: session.businessSphere,
    clientPersona: session.clientPersona,
    domain: session.domain,
    specialization: session.specialization,
    vacancyText: session.vacancyText,
  };

  const historyTurns = existingMessages.map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));
  historyTurns.push({ role: "user", content: enrichedUserContent });

  const aiResult = await generateStructuredJson({
    systemPrompt: buildRespondSystemPrompt(promptCtx),
    messages: historyTurns,
    schema: turnEvaluationResponseSchema,
  });

  const evaluation: TurnEvaluation = aiResult.evaluation;

  const [savedUserMsg] = await db
    .insert(trainingMessages)
    .values({
      sessionId: session.id,
      role: "user",
      content: params.content,
      evaluationJson: evaluation,
      inputMode: params.inputMode,
    })
    .returning();

  const [savedAssistantMsg] = await db
    .insert(trainingMessages)
    .values({
      sessionId: session.id,
      role: "assistant",
      content: aiResult.nextPrompt,
      questionPayloadJson:
        (aiResult.nextQuestionPayload as QuestionPayload | undefined) ?? {
          kind: session.direction === "sales" ? "simulation" : "open",
        },
      inputMode: "text",
    })
    .returning();

  if (evaluation.score < 75) {
    const topicKey =
      evaluation.weakTopicKey ||
      session.methodology ||
      session.specialization ||
      session.format;
    const topicLabel =
      evaluation.weakTopicLabel ||
      (session.methodology
        ? `Методика ${session.methodology}`
        : session.specialization || "Навыки интервью");

    await db.insert(mistakeItems).values({
      userId: params.userId,
      sessionId: session.id,
      direction: session.direction,
      topicKey,
      topicLabel,
      mistakeSummary:
        evaluation.weaknesses[0] ?? evaluation.argumentation.slice(0, 220),
      recommendation:
        evaluation.recommendations[0] ??
        "Повторите материал в Базе знаний и сравните ответ с улучшенным вариантом.",
      score: evaluation.score,
      status: "open",
    });
  }

  const [updatedSession] = await db
    .update(trainingSessions)
    .set({
      currentQuestionIndex: session.currentQuestionIndex + 1,
    })
    .where(eq(trainingSessions.id, session.id))
    .returning();

  const allMessages = [...existingMessages, savedUserMsg, savedAssistantMsg];
  const mask = updatedSession.isExamMode && updatedSession.status === "active";

  return {
    session: serializeSession(updatedSession),
    messages: serializeMessages(allMessages, mask),
    evaluation: mask ? null : evaluation,
  };
}

export async function generateSessionHint(params: {
  sessionId: string;
  userId: string;
}) {
  const db = getDb();
  const [session] = await db
    .select()
    .from(trainingSessions)
    .where(
      and(
        eq(trainingSessions.id, params.sessionId),
        eq(trainingSessions.userId, params.userId)
      )
    )
    .limit(1);

  if (!session) {
    throw new SessionRuleError("Сессия не найдена.", 404);
  }
  if (session.isExamMode) {
    throw new SessionRuleError("Подсказки отключены в режиме экзамена.", 403);
  }

  const messages = await db
    .select()
    .from(trainingMessages)
    .where(eq(trainingMessages.sessionId, session.id))
    .orderBy(asc(trainingMessages.createdAt));

  const promptCtx: SessionPromptContext = {
    direction: session.direction as TrainingDirection,
    format: session.format,
    difficulty: session.difficulty,
    methodology: session.methodology,
    businessSphere: session.businessSphere,
    clientPersona: session.clientPersona,
    domain: session.domain,
    specialization: session.specialization,
    vacancyText: session.vacancyText,
  };

  const res = await generateStructuredJson({
    systemPrompt: buildHintSystemPrompt(promptCtx),
    messages: messages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
    schema: hintResponseSchema,
  });

  const lastAssistant = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");
  if (lastAssistant) {
    await db
      .update(trainingMessages)
      .set({ usedHint: true })
      .where(eq(trainingMessages.id, lastAssistant.id));
  }

  return res.hint;
}

export async function finishTrainingSession(params: {
  sessionId: string;
  userId: string;
}) {
  const db = getDb();
  const [session] = await db
    .select()
    .from(trainingSessions)
    .where(
      and(
        eq(trainingSessions.id, params.sessionId),
        eq(trainingSessions.userId, params.userId)
      )
    )
    .limit(1);

  if (!session) {
    throw new SessionRuleError("Сессия не найдена.", 404);
  }

  const messages = await db
    .select()
    .from(trainingMessages)
    .where(eq(trainingMessages.sessionId, session.id))
    .orderBy(asc(trainingMessages.createdAt));

  if (session.status === "completed" && session.summaryJson) {
    return {
      session: serializeSession(session),
      messages: serializeMessages(messages, false),
    };
  }

  const evaluations = messages
    .map((m) => m.evaluationJson)
    .filter((e): e is TurnEvaluation => Boolean(e));

  const overallScore =
    evaluations.length > 0
      ? Math.round(
          evaluations.reduce((sum, e) => sum + e.score, 0) / evaluations.length
        )
      : 0;

  const strengths = Array.from(
    new Set(evaluations.flatMap((e) => e.strengths))
  ).slice(0, 5);
  const weaknesses = Array.from(
    new Set(evaluations.flatMap((e) => e.weaknesses))
  ).slice(0, 5);
  const recommendations = Array.from(
    new Set(evaluations.flatMap((e) => e.recommendations))
  ).slice(0, 5);

  const verdict =
    evaluations.length === 0
      ? "Сессия завершена без оценённых ответов."
      : overallScore >= 85
        ? `Отличный результат (${overallScore}/100): уверенное владение структурой и аргументацией.`
        : overallScore >= 65
          ? `Хорошая база (${overallScore}/100): есть потенциал усилить конкретику и закрытие шагов.`
          : `Требуется доработка (${overallScore}/100): разберите слабые темы в разделе «Работа над ошибками».`;

  const summary: SessionSummaryDTO = {
    overallScore,
    strengths,
    weaknesses,
    recommendations:
      recommendations.length > 0
        ? recommendations
        : ["Пройдите ещё одну тренировку с опорой на улучшенные варианты ответов."],
    verdict,
  };

  const [updatedSession] = await db
    .update(trainingSessions)
    .set({
      status: "completed",
      totalScore: overallScore,
      summaryJson: summary,
      completedAt: new Date(),
    })
    .where(eq(trainingSessions.id, session.id))
    .returning();

  return {
    session: serializeSession(updatedSession),
    messages: serializeMessages(messages, false),
  };
}
