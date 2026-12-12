import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { trainingSessions } from "@/db/schema";
import type { DifficultyLevel, TrainingDirection } from "@/types/training";

const LADDER: DifficultyLevel[] = ["junior", "middle", "senior", "lead"];

export async function computeAdaptiveDifficulty(params: {
  userId: string;
  direction: TrainingDirection;
  methodology?: string | null;
}): Promise<{ difficulty: DifficultyLevel; reason: string }> {
  try {
    const db = getDb();
    const rows = await db
      .select({
        difficulty: trainingSessions.difficulty,
        totalScore: trainingSessions.totalScore,
        methodology: trainingSessions.methodology,
      })
      .from(trainingSessions)
      .where(
        and(
          eq(trainingSessions.userId, params.userId),
          eq(trainingSessions.direction, params.direction),
          eq(trainingSessions.status, "completed")
        )
      )
      .orderBy(desc(trainingSessions.completedAt))
      .limit(5);

    const scored = rows.filter(
      (r): r is typeof r & { totalScore: number } =>
        typeof r.totalScore === "number"
    );

    if (scored.length === 0) {
      return {
        difficulty: "middle",
        reason: "Стартовый уровень Middle (ещё нет завершённых тренировок в этом направлении).",
      };
    }

    const avg = Math.round(
      scored.reduce((acc, r) => acc + r.totalScore, 0) / scored.length
    );

    const latestLevel = (scored[0].difficulty as DifficultyLevel) || "middle";
    const idx = Math.max(0, LADDER.indexOf(latestLevel));
    const maxIdx = params.direction === "sales" ? 2 : 3;

    if (avg >= 82 && scored.length >= 2 && idx < maxIdx) {
      const next = LADDER[idx + 1];
      return {
        difficulty: next,
        reason: `Средний балл за последние ${scored.length} сессии — ${avg}/100. Сложность повышена до ${next.toUpperCase()}.`,
      };
    }

    if (avg <= 52 && idx > 0) {
      const prev = LADDER[idx - 1];
      return {
        difficulty: prev,
        reason: `Средний балл — ${avg}/100. Сложность снижена до ${prev.toUpperCase()} для уверенного закрепления базы.`,
      };
    }

    return {
      difficulty: latestLevel,
      reason: `Оптимальный уровень ${latestLevel.toUpperCase()} на основе среднего балла ${avg}/100.`,
    };
  } catch {
    return {
      difficulty: "middle",
      reason: "Уровень Middle по умолчанию.",
    };
  }
}
