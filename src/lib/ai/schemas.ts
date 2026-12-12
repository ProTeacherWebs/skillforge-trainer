import { z } from "zod";

export const questionPayloadSchema = z.object({
  kind: z.enum(["open", "mcq", "case", "bug_fix", "simulation"]),
  title: z.string().optional(),
  context: z.string().optional(),
  options: z.array(z.string()).optional(),
  correctIndex: z.number().int().min(0).max(3).optional(),
  optionExplanations: z.array(z.string()).optional(),
  flawedCodeOrSolution: z.string().optional(),
  expectedBugsCount: z.number().int().min(1).max(10).optional(),
});

export const openingTaskSchema = z.object({
  content: z.string().min(5),
  questionPayload: questionPayloadSchema,
});

export const turnEvaluationSchema = z.object({
  score: z.number().min(0).max(100).transform((n) => Math.round(n)),
  subscores: z.object({
    methodologyOrAccuracy: z.number().min(0).max(100).transform((n) => Math.round(n)),
    argumentation: z.number().min(0).max(100).transform((n) => Math.round(n)),
    structure: z.number().min(0).max(100).transform((n) => Math.round(n)),
    communication: z.number().min(0).max(100).transform((n) => Math.round(n)),
  }),
  argumentation: z.string().min(5),
  methodologyChecklist: z
    .array(
      z.object({
        step: z.string(),
        passed: z.boolean(),
        comment: z.string(),
      })
    )
    .default([]),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  recommendations: z.array(z.string()).default([]),
  improvedAnswer: z.string().min(5),
  weakTopicKey: z.string().optional(),
  weakTopicLabel: z.string().optional(),
});

export const turnEvaluationResponseSchema = z.object({
  evaluation: turnEvaluationSchema,
  nextPrompt: z.string().min(3),
  nextQuestionPayload: questionPayloadSchema.optional(),
  shouldContinue: z.boolean().default(true),
});

export const hintResponseSchema = z.object({
  hint: z.string().min(5),
});

export const sessionSummarySchema = z.object({
  overallScore: z.number().min(0).max(100).transform((n) => Math.round(n)),
  strengths: z.array(z.string()).default([]),
  weaknesses: z.array(z.string()).default([]),
  recommendations: z.array(z.string()).default([]),
  verdict: z.string().min(5),
});

export const learningPlanResponseSchema = z.object({
  title: z.string().min(3),
  modules: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        description: z.string(),
        direction: z.enum(["sales", "interview"]),
        methodology: z
          .enum([
            "PAS",
            "AIDA",
            "BAB",
            "4P",
            "4U",
            "FAB",
            "ACCA",
            "PASTOR",
            "QUEST",
            "SLAP",
            "STAR",
            "HSO",
          ])
          .optional(),
        domain: z.string().optional(),
        format: z.string(),
        completed: z.boolean().default(false),
        priority: z.enum(["high", "medium", "low"]).default("medium"),
      })
    )
    .min(3)
    .max(10),
});
