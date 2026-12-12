import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { mistakeItems } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const patchMistakeSchema = z.object({
  status: z.enum(["open", "resolved"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Требуется авторизация." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = patchMistakeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ message: "Некорректный статус." }, { status: 400 });
    }

    const { id } = await context.params;
    const db = getDb();
    const [updated] = await db
      .update(mistakeItems)
      .set({
        status: parsed.data.status,
        resolvedAt: parsed.data.status === "resolved" ? new Date() : null,
      })
      .where(and(eq(mistakeItems.id, id), eq(mistakeItems.userId, user.id)))
      .returning();

    if (!updated) {
      return NextResponse.json({ message: "Запись не найдена." }, { status: 404 });
    }

    return NextResponse.json({ mistake: updated });
  } catch (err) {
    console.error("Mistake PATCH error:", err);
    return NextResponse.json(
      { message: "Ошибка обновления статуса." },
      { status: 500 }
    );
  }
}
