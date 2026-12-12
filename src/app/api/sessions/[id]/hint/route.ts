import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { AiConfigError } from "@/lib/ai/client";
import { generateSessionHint, SessionRuleError } from "@/lib/training-engine";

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
    const hint = await generateSessionHint({ sessionId: id, userId: user.id });
    return NextResponse.json({ hint });
  } catch (err) {
    if (err instanceof SessionRuleError) {
      return NextResponse.json({ message: err.message }, { status: err.status });
    }
    if (err instanceof AiConfigError) {
      return NextResponse.json(
        { code: err.code, message: err.message },
        { status: 503 }
      );
    }
    console.error("Hint error:", err);
    return NextResponse.json(
      { message: "Не удалось получить подсказку." },
      { status: 500 }
    );
  }
}
