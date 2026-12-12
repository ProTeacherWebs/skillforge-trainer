import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { AiConfigError } from "@/lib/ai/client";
import { processUserResponse, SessionRuleError } from "@/lib/training-engine";

const respondSchema = z.object({
  content: z.string().trim().min(1, "Ответ не может быть пустым").max(8000),
  inputMode: z.enum(["text", "voice", "choice"]).default("text"),
  choiceIndex: z.number().int().min(0).max(3).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Требуется авторизация." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = respondSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? "Некорректный ответ." },
        { status: 400 }
      );
    }

    const { id } = await context.params;
    const result = await processUserResponse({
      sessionId: id,
      userId: user.id,
      ...parsed.data,
    });

    return NextResponse.json(result);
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
    console.error("Session respond error:", err);
    return NextResponse.json(
      {
        message:
          err instanceof Error ? err.message : "Ошибка при оценке ответа.",
      },
      { status: 500 }
    );
  }
}
