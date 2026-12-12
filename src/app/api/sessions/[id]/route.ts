import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { trainingMessages, trainingSessions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { serializeMessages, serializeSession } from "@/lib/training-engine";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { message: "Войдите или создайте сессию для доступа к тренировке." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const db = getDb();
    const [session] = await db
      .select()
      .from(trainingSessions)
      .where(
        and(eq(trainingSessions.id, id), eq(trainingSessions.userId, user.id))
      )
      .limit(1);

    if (!session) {
      return NextResponse.json(
        { message: "Тренировочная сессия не найдена." },
        { status: 404 }
      );
    }

    const messages = await db
      .select()
      .from(trainingMessages)
      .where(eq(trainingMessages.sessionId, session.id))
      .orderBy(asc(trainingMessages.createdAt));

    const mask = session.isExamMode && session.status === "active";

    return NextResponse.json({
      session: serializeSession(session),
      messages: serializeMessages(messages, mask),
    });
  } catch (err) {
    console.error("Session GET error:", err);
    return NextResponse.json(
      { message: "Ошибка загрузки сессии." },
      { status: 500 }
    );
  }
}
