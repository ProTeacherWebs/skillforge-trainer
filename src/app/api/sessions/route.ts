import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { trainingSessions } from "@/db/schema";
import { getCurrentUser, getOrCreateUser } from "@/lib/auth";
import { AiConfigError } from "@/lib/ai/client";
import { serializeSession, startTrainingSession } from "@/lib/training-engine";

const createSessionSchema = z.object({
  direction: z.enum(["sales", "interview"]),
  format: z.string().min(1),
  methodology: z.string().nullable().optional(),
  businessSphere: z.string().nullable().optional(),
  clientPersona: z.string().nullable().optional(),
  domain: z.string().nullable().optional(),
  specialization: z.string().nullable().optional(),
  vacancyText: z.string().nullable().optional(),
  customScenarioId: z.string().uuid().nullable().optional(),
  difficulty: z.enum(["junior", "middle", "senior", "lead"]).default("middle"),
  isAdaptive: z.boolean().default(false),
  isExamMode: z.boolean().default(false),
  examDurationSec: z.number().int().min(60).max(7200).nullable().optional(),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ sessions: [] });
    }
    const db = getDb();
    const rows = await db
      .select()
      .from(trainingSessions)
      .where(eq(trainingSessions.userId, user.id))
      .orderBy(desc(trainingSessions.createdAt))
      .limit(100);

    return NextResponse.json({
      sessions: rows.map(serializeSession),
    });
  } catch (err) {
    console.error("Sessions GET error:", err);
    return NextResponse.json({ sessions: [] });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = createSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? "Некорректные параметры тренировки." },
        { status: 400 }
      );
    }

    const user = await getOrCreateUser();
    const result = await startTrainingSession({
      userId: user.id,
      source: "web",
      ...parsed.data,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof AiConfigError) {
      return NextResponse.json(
        { code: err.code, message: err.message },
        { status: 503 }
      );
    }
    console.error("Sessions POST error:", err);
    return NextResponse.json(
      {
        message:
          err instanceof Error
            ? err.message
            : "Не удалось запустить тренировку.",
      },
      { status: 500 }
    );
  }
}
