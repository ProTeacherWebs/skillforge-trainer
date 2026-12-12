import crypto from "crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getOrCreateUser } from "@/lib/auth";

export async function POST() {
  try {
    const user = await getOrCreateUser();
    const code = crypto.randomBytes(3).toString("hex").toUpperCase();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const db = getDb();
    await db
      .update(users)
      .set({
        linkCode: code,
        linkCodeExpiresAt: expiresAt,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    const botUsername = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "");
    const telegramUrl = botUsername
      ? `https://t.me/${botUsername}?start=link_${code}`
      : null;

    return NextResponse.json({
      code,
      expiresAt: expiresAt.toISOString(),
      telegramUrl,
    });
  } catch (err) {
    console.error("Telegram link code error:", err);
    return NextResponse.json(
      { message: "Не удалось сгенерировать код привязки." },
      { status: 500 }
    );
  }
}
