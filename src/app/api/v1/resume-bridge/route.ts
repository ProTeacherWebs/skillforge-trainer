import crypto from "crypto";
import { z } from "zod";
import { getDb } from "@/db";
import { resumeInvites } from "@/db/schema";
import { corsOptionsResponse, jsonWithCors } from "@/lib/cors";

const bridgeSchema = z.object({
  jobTitle: z.string().trim().min(2, "Укажите должность").max(200),
  matchPercent: z.number().min(0).max(100).transform((n) => Math.round(n)),
  missingSkills: z
    .array(z.string().trim().min(1))
    .min(1, "Передайте хотя бы один недостающий навык")
    .max(25),
  vacancyDescription: z
    .string()
    .trim()
    .min(10, "Укажите описание вакансии")
    .max(12000),
  candidateName: z.string().trim().max(100).optional(),
});

export function OPTIONS() {
  return corsOptionsResponse();
}

export async function POST(req: Request) {
  try {
    const requiredKey = process.env.RESUME_BRIDGE_API_KEY?.trim();
    if (requiredKey) {
      const provided =
        req.headers.get("x-api-key") ||
        req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
      if (provided !== requiredKey) {
        return jsonWithCors({ message: "Неверный API-ключ" }, 401);
      }
    }

    const body = await req.json().catch(() => null);
    const parsed = bridgeSchema.safeParse(body);
    if (!parsed.success) {
      return jsonWithCors(
        { message: parsed.error.issues[0]?.message ?? "Некорректный формат данных." },
        400
      );
    }

    const shortCode = crypto.randomBytes(4).toString("hex");
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const db = getDb();
    await db.insert(resumeInvites).values({
      shortCode,
      jobTitle: parsed.data.jobTitle,
      matchPercent: parsed.data.matchPercent,
      missingSkillsJson: parsed.data.missingSkills,
      vacancyDescription: parsed.data.vacancyDescription,
      candidateName: parsed.data.candidateName ?? null,
      expiresAt,
    });

    const reqOrigin = new URL(req.url).origin;
    const baseUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || reqOrigin).replace(
      /\/$/,
      ""
    );
    const webUrl = `${baseUrl}/r/${shortCode}`;
    const botUsername = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "").trim();
    const telegramUrl = botUsername
      ? `https://t.me/${botUsername}?start=rb_${shortCode}`
      : null;

    return jsonWithCors(
      {
        code: shortCode,
        webUrl,
        telegramUrl,
        jobTitle: parsed.data.jobTitle,
        matchPercent: parsed.data.matchPercent,
        missingSkills: parsed.data.missingSkills,
        expiresAt: expiresAt.toISOString(),
      },
      201
    );
  } catch (err) {
    console.error("Resume bridge POST error:", err);
    return jsonWithCors(
      { message: "Ошибка создания приглашения." },
      500
    );
  }
}
