import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const patchProfileSchema = z.object({
  name: z.string().trim().min(2, "Минимум 2 символа").max(80),
});

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function PATCH(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Требуется авторизация." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = patchProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? "Некорректное имя." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [updated] = await db
      .update(users)
      .set({ name: parsed.data.name, updatedAt: new Date() })
      .where(eq(users.id, user.id))
      .returning();

    return NextResponse.json({
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        isGuest: updated.isGuest,
        telegramId: updated.telegramId,
        telegramUsername: updated.telegramUsername,
      },
    });
  } catch (err) {
    console.error("Profile PATCH error:", err);
    return NextResponse.json(
      { message: "Ошибка обновления профиля." },
      { status: 500 }
    );
  }
}
