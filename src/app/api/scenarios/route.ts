import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { customScenarios } from "@/db/schema";
import { getCurrentUser, getOrCreateUser } from "@/lib/auth";

const createScenarioSchema = z.object({
  direction: z.enum(["sales", "interview"]),
  title: z.string().trim().min(2, "Укажите название").max(160),
  methodology: z.string().trim().max(30).nullable().optional(),
  businessSphere: z.string().trim().max(120).nullable().optional(),
  productDescription: z.string().trim().max(2500).nullable().optional(),
  targetAudience: z.string().trim().max(1200).nullable().optional(),
  clientPersona: z.string().trim().max(40).nullable().optional(),
  specialization: z.string().trim().max(160).nullable().optional(),
  vacancyText: z.string().trim().max(8000).nullable().optional(),
  difficulty: z.enum(["junior", "middle", "senior", "lead"]).default("middle"),
});

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ scenarios: [] });
    }

    const url = new URL(req.url);
    const direction = url.searchParams.get("direction");
    const db = getDb();

    const condition =
      direction === "sales" || direction === "interview"
        ? and(
            eq(customScenarios.userId, user.id),
            eq(customScenarios.direction, direction)
          )
        : eq(customScenarios.userId, user.id);

    const rows = await db
      .select()
      .from(customScenarios)
      .where(condition)
      .orderBy(desc(customScenarios.createdAt));

    return NextResponse.json({ scenarios: rows });
  } catch (err) {
    console.error("Scenarios GET error:", err);
    return NextResponse.json({ scenarios: [] });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getOrCreateUser();
    const body = await req.json().catch(() => null);
    const parsed = createScenarioSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0]?.message ?? "Некорректные данные сценария." },
        { status: 400 }
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(customScenarios)
      .values({
        userId: user.id,
        direction: parsed.data.direction,
        title: parsed.data.title,
        methodology: parsed.data.methodology ?? null,
        businessSphere: parsed.data.businessSphere ?? null,
        productDescription: parsed.data.productDescription ?? null,
        targetAudience: parsed.data.targetAudience ?? null,
        clientPersona: parsed.data.clientPersona ?? null,
        specialization: parsed.data.specialization ?? null,
        vacancyText: parsed.data.vacancyText ?? null,
        difficulty: parsed.data.difficulty,
      })
      .returning();

    return NextResponse.json({ scenario: created }, { status: 201 });
  } catch (err) {
    console.error("Scenarios POST error:", err);
    return NextResponse.json(
      { message: "Ошибка сохранения сценария." },
      { status: 500 }
    );
  }
}
