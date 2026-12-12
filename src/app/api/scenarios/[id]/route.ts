import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { customScenarios } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Требуется авторизация." }, { status: 401 });
    }

    const { id } = await context.params;
    const db = getDb();
    const deleted = await db
      .delete(customScenarios)
      .where(and(eq(customScenarios.id, id), eq(customScenarios.userId, user.id)))
      .returning({ id: customScenarios.id });

    if (deleted.length === 0) {
      return NextResponse.json({ message: "Сценарий не найден." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Scenarios DELETE error:", err);
    return NextResponse.json(
      { message: "Ошибка удаления сценария." },
      { status: 500 }
    );
  }
}
