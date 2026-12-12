import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { resumeInvites } from "@/db/schema";
import { corsOptionsResponse, jsonWithCors } from "@/lib/cors";

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const db = getDb();
    const [invite] = await db
      .select()
      .from(resumeInvites)
      .where(eq(resumeInvites.shortCode, code))
      .limit(1);

    if (!invite) {
      return jsonWithCors({ message: "Приглашение не найдено." }, 404);
    }

    if (invite.expiresAt.getTime() < Date.now()) {
      return jsonWithCors({ message: "Срок действия ссылки истёк." }, 410);
    }

    const botUsername = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "").trim();
    const telegramUrl = botUsername
      ? `https://t.me/${botUsername}?start=rb_${invite.shortCode}`
      : null;

    return jsonWithCors({
      shortCode: invite.shortCode,
      jobTitle: invite.jobTitle,
      matchPercent: invite.matchPercent,
      missingSkills: invite.missingSkillsJson,
      vacancyDescription: invite.vacancyDescription,
      candidateName: invite.candidateName,
      telegramUrl,
      expiresAt: invite.expiresAt.toISOString(),
    });
  } catch (err) {
    console.error("Resume bridge GET error:", err);
    return jsonWithCors({ message: "Ошибка загрузки приглашения." }, 500);
  }
}
