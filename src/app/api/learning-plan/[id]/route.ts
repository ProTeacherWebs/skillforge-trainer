import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { learningPlans } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

const patchModuleSchema = z.object({
  moduleId: z.string().min(1),
  completed: z.boolean(),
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
    const parsed = patchModuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ message: "Некорректные данные." }, { status: 400 });
    }

    const { id } = await context.params;
    const db = getDb();
    const [plan] = await db
      .select()
      .from(learningPlans)
      .where(and(eq(learningPlans.id, id), eq(learningPlans.userId, user.id)))
      .limit(1);

    if (!plan) {
      return NextResponse.json({ message: "План не найден." }, { status: 404 });
    }

    const updatedModules = plan.modulesJson.map((m) =>
      m.id === parsed.data.moduleId
        ? { ...m, completed: parsed.data.completed }
        : m
    );

    await db
      .update(learningPlans)
      .set({ modulesJson: updatedModules, updatedAt: new Date() })
      .where(eq(learningPlans.id, plan.id));

    return NextResponse.json({ ok: true, modules: updatedModules });
  } catch (err) {
    console.error("LearningPlan PATCH error:", err);
    return NextResponse.json(
      { message: "Ошибка обновления модуля плана." },
      { status: 500 }
    );
  }
}
