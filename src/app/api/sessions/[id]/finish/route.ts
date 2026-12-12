import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { finishTrainingSession, SessionRuleError } from "@/lib/training-engine";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Требуется авторизация." }, { status: 401 });
    }

    const { id } = await context.params;
    const result = await finishTrainingSession({
      sessionId: id,
      userId: user.id,
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof SessionRuleError) {
      return NextResponse.json({ message: err.message }, { status: err.status });
    }
    console.error("Finish session error:", err);
    return NextResponse.json(
      { message: "Не удалось завершить тренировку." },
      { status: 500 }
    );
  }
}
