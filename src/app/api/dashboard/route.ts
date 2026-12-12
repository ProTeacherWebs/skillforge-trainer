import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { mistakeItems, trainingSessions } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { computeAdaptiveDifficulty } from "@/lib/adaptive";

function computeStreakDays(dates: Date[]): number {
  if (dates.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(dates.map((d) => d.toISOString().slice(0, 10)))
  ).sort((a, b) => (a < b ? 1 : -1));

  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (uniqueDays[0] !== today && uniqueDays[0] !== yesterday) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(uniqueDays[i - 1]).getTime();
    const curr = new Date(uniqueDays[i]).getTime();
    if (Math.round((prev - curr) / 86400000) === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({
        kpis: {
          totalSessions: 0,
          completedSessions: 0,
          avgScore: 0,
          streakDays: 0,
          openMistakes: 0,
        },
        adaptive: {
          recommendedDifficulty: "middle",
          reason: "Начните первую тренировку для калибровки сложности.",
        },
        scoreHistory: [],
        skillBreakdown: [],
      });
    }

    const db = getDb();
    const sessions = await db
      .select()
      .from(trainingSessions)
      .where(eq(trainingSessions.userId, user.id))
      .orderBy(desc(trainingSessions.createdAt))
      .limit(100);

    const openMistakesRows = await db
      .select({ id: mistakeItems.id })
      .from(mistakeItems)
      .where(
        and(
          eq(mistakeItems.userId, user.id),
          eq(mistakeItems.status, "open")
        )
      );

    const completed = sessions.filter(
      (s) => s.status === "completed" && typeof s.totalScore === "number"
    );
    const avgScore =
      completed.length > 0
        ? Math.round(
            completed.reduce((sum, s) => sum + (s.totalScore ?? 0), 0) /
              completed.length
          )
        : 0;

    const streakDays = computeStreakDays(sessions.map((s) => s.createdAt));

    const scoreHistory = [...completed]
      .slice(0, 12)
      .reverse()
      .map((s) => ({
        date: new Intl.DateTimeFormat("ru-RU", {
          day: "2-digit",
          month: "short",
        }).format(s.completedAt ?? s.createdAt),
        score: s.totalScore ?? 0,
        label: s.methodology || s.specialization || s.direction,
      }));

    const groups = new Map<string, { total: number; count: number }>();
    for (const s of completed) {
      const key =
        s.methodology ||
        s.specialization ||
        (s.direction === "sales" ? "Продажи" : "Собеседование");
      const current = groups.get(key) ?? { total: 0, count: 0 };
      current.total += s.totalScore ?? 0;
      current.count += 1;
      groups.set(key, current);
    }

    const skillBreakdown = Array.from(groups.entries())
      .slice(0, 8)
      .map(([name, stats]) => ({
        name,
        avgScore: Math.round(stats.total / stats.count),
        count: stats.count,
      }));

    const latestDirection =
      (sessions[0]?.direction as "sales" | "interview" | undefined) ?? "sales";
    const adaptive = await computeAdaptiveDifficulty({
      userId: user.id,
      direction: latestDirection,
    });

    return NextResponse.json({
      kpis: {
        totalSessions: sessions.length,
        completedSessions: completed.length,
        avgScore,
        streakDays,
        openMistakes: openMistakesRows.length,
      },
      adaptive: {
        recommendedDifficulty: adaptive.difficulty,
        reason: adaptive.reason,
      },
      scoreHistory,
      skillBreakdown,
    });
  } catch (err) {
    console.error("Dashboard GET error:", err);
    return NextResponse.json(
      { message: "Ошибка загрузки статистики." },
      { status: 500 }
    );
  }
}
