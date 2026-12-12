import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { resumeInvites } from "@/db/schema";
import { getOrCreateUser } from "@/lib/auth";
import { AiConfigError } from "@/lib/ai/client";
import { corsOptionsResponse, jsonWithCors } from "@/lib/cors";
import { startTrainingSession } from "@/lib/training-engine";

const startSchema = z.object({
  focusSkills: z.array(z.string()).optional(),
  format: z
    .enum([
      "open_question",
      "mcq",
      "live_interview",
      "practical_case",
      "bug_fix",
    ])
    .default("live_interview"),
});

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = startSchema.safeParse(body);
    if (!parsed.success) {
      return jsonWithCors({ message: "Некорректные параметры." }, 400);
    }

    const db = getDb();
    const [invite] = await db
      .select()
      .from(resumeInvites)
      .where(eq(resumeInvites.shortCode, code))
      .limit(1);

    if (!invite) {
      return jsonWithCors({ message: "Приглашение не найдено." }, 404);
    }

    const user = await getOrCreateUser();
    const focusSkills =
      parsed.data.focusSkills && parsed.data.focusSkills.length > 0
        ? parsed.data.focusSkills
        : invite.missingSkillsJson;

    const result = await startTrainingSession({
      userId: user.id,
      source: "web",
      direction: "interview",
      format: parsed.data.format,
      domain: "По вакансии из конструктора резюме",
      specialization: invite.jobTitle,
      vacancyText: invite.vacancyDescription,
      resumeInviteId: invite.id,
      focusSkills,
      isAdaptive: true,
    });

    await db
      .update(resumeInvites)
      .set({ usageCount: sql`${resumeInvites.usageCount} + 1` })
      .where(eq(resumeInvites.id, invite.id));

    return jsonWithCors(result, 201);
  } catch (err) {
    if (err instanceof AiConfigError) {
      return jsonWithCors({ code: err.code, message: err.message }, 503);
    }
    console.error("Resume bridge start error:", err);
    return jsonWithCors(
      { message: "Не удалось запустить тренировку по вакансии." },
      500
    );
  }
}
