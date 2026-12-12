import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { learningPlans, mistakeItems, trainingSessions } from "@/db/schema";
import { getCurrentUser, getOrCreateUser } from "@/lib/auth";
import { AiConfigError, generateStructuredJson } from "@/lib/ai/client";
import { buildLearningPlanPrompt } from "@/lib/ai/prompts";
import { learningPlanResponseSchema } from "@/lib/ai/schemas";

const generatePlanSchema = z.object({
  goal: z.string().trim().min(5, "Опишите цель обучения").max(400),
  direction: z.enum(["both", "sales", "interview"]).default("both"),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ plan: null });
    }
    const db = getDb();
    const [plan] = await db
      .select()
      .from(learningPlans)
      .where(eq(learningPlans.userId, user.id))
      .orderBy(desc(learningPlans.updatedAt))
      .limit(1);

    if (!plan) {
      return NextResponse.json({ plan: null });
    }

    return NextResponse.json({
      plan: {
        id: plan.id,
        title: plan.title,
        goal: plan.goal,
        direction: plan.direction,
        modules: plan.modulesJson,
        createdAt: plan.createdAt.toISOString(),
        updatedAt: plan.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("LearningPlan GET error:", err);
    return NextResponse.json({ plan: null });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = generatePlanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? "Некорректные данные." },
        { status: 400 }
      );
    }

    const user = await getOrCreateUser();
    const db = getDb();

    const openMistakes = await db
      .select({ topicLabel: mistakeItems.topicLabel })
      .from(mistakeItems)
      .where(
        and(
          eq(mistakeItems.userId, user.id),
          eq(mistakeItems.status, "open")
        )
      )
      .limit(10);

    const recentSessions = await db
      .select({ totalScore: trainingSessions.totalScore })
      .from(trainingSessions)
      .where(
        and(
          eq(trainingSessions.userId, user.id),
          eq(trainingSessions.status, "completed")
        )
      )
      .orderBy(desc(trainingSessions.completedAt))
      .limit(10);

    const scored = recentSessions.filter(
      (s): s is { totalScore: number } => typeof s.totalScore === "number"
    );
    const recentAvg =
      scored.length > 0
        ? Math.round(
            scored.reduce((a, b) => a + b.totalScore, 0) / scored.length
          )
        : 0;

    const generated = await generateStructuredJson({
      systemPrompt: buildLearningPlanPrompt({
        goal: parsed.data.goal,
        direction: parsed.data.direction,
        weakTopics: Array.from(new Set(openMistakes.map((m) => m.topicLabel))),
        recentAvg,
      }),
      messages: [
        { role: "user", content: "Сгенерируй персональный план обучения." },
      ],
      schema: learningPlanResponseSchema,
    });

    const [created] = await db
      .insert(learningPlans)
      .values({
        userId: user.id,
        title: generated.title,
        goal: parsed.data.goal,
        direction: parsed.data.direction,
        modulesJson: generated.modules,
      })
      .returning();

    return NextResponse.json(
      {
        plan: {
          id: created.id,
          title: created.title,
          goal: created.goal,
          direction: created.direction,
          modules: created.modulesJson,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof AiConfigError) {
      return NextResponse.json(
        { code: err.code, message: err.message },
        { status: 503 }
      );
    }
    console.error("LearningPlan POST error:", err);
    return NextResponse.json(
      { message: "Не удалось сформировать план обучения." },
      { status: 500 }
    );
  }
}
