import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { createAuthSession, getCurrentUser, hashPassword } from "@/lib/auth";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Минимум 2 символа").max(80),
  email: z.string().trim().email("Некорректный email").toLowerCase(),
  password: z.string().min(6, "Пароль минимум 6 символов").max(128),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? "Некорректные данные." },
        { status: 400 }
      );
    }

    const db = getDb();
    const { name, email, password } = parsed.data;
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { message: "Пользователь с таким email уже существует." },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const current = await getCurrentUser();

    if (current && current.isGuest) {
      const [upgraded] = await db
        .update(users)
        .set({
          name,
          email,
          passwordHash,
          isGuest: false,
          updatedAt: new Date(),
        })
        .where(eq(users.id, current.id))
        .returning();

      return NextResponse.json({
        user: {
          id: upgraded.id,
          name: upgraded.name,
          email: upgraded.email,
          isGuest: upgraded.isGuest,
          telegramId: upgraded.telegramId,
          telegramUsername: upgraded.telegramUsername,
        },
      });
    }

    const [created] = await db
      .insert(users)
      .values({
        name,
        email,
        passwordHash,
        isGuest: false,
      })
      .returning();

    await createAuthSession(created.id);

    return NextResponse.json(
      {
        user: {
          id: created.id,
          name: created.name,
          email: created.email,
          isGuest: created.isGuest,
          telegramId: created.telegramId,
          telegramUsername: created.telegramUsername,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { message: "Ошибка сервера при регистрации." },
      { status: 500 }
    );
  }
}
