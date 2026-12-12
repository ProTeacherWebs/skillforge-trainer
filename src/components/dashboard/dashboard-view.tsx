"use client";

import * as React from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import {
  ChartLineUp,
  Target,
  WarningOctagon,
  Fire,
  Sparkle,
  ArrowRight,
} from "@phosphor-icons/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDifficultyLabel } from "@/lib/utils";

export interface DashboardPayload {
  kpis: {
    totalSessions: number;
    completedSessions: number;
    avgScore: number;
    streakDays: number;
    openMistakes: number;
  };
  adaptive: {
    recommendedDifficulty: string;
    reason: string;
  };
  scoreHistory: { date: string; score: number; label: string }[];
  skillBreakdown: { name: string; avgScore: number; count: number }[];
}

const emptySubscribe = () => () => {};

export function DashboardView() {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [loading, setLoading] = React.useState(true);
  const [data, setData] = React.useState<DashboardPayload | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch("/api/dashboard")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) {
          setData(json);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  const kpis = data?.kpis ?? {
    totalSessions: 0,
    completedSessions: 0,
    avgScore: 0,
    streakDays: 0,
    openMistakes: 0,
  };
  const scoreHistory = data?.scoreHistory ?? [];
  const skillBreakdown = data?.skillBreakdown ?? [];

  return (
    <div className="space-y-6 pb-10">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 divide-y divide-border rounded-xl border border-border bg-surface sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary">
              Завершено тренировок
            </span>
            <Target className="h-4 w-4 text-accent" weight="bold" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-primary">
            {kpis.completedSessions}
          </p>
          <p className="mt-1 text-xs text-muted">
            Всего начато: {kpis.totalSessions}
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary">
              Средний балл
            </span>
            <ChartLineUp className="h-4 w-4 text-success" weight="bold" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-primary">
            {kpis.avgScore}
            <span className="text-base font-normal text-muted">/100</span>
          </p>
          <p className="mt-1 text-xs text-muted">По завершённым сессиям</p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary">
              Серия активности
            </span>
            <Fire className="h-4 w-4 text-warning" weight="fill" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-primary">
            {kpis.streakDays}
            <span className="ml-1 text-sm font-normal text-muted">дн.</span>
          </p>
          <p className="mt-1 text-xs text-muted">Регулярная практика</p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-secondary">
              Тем на повторении
            </span>
            <WarningOctagon className="h-4 w-4 text-danger" weight="bold" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-primary">
            {kpis.openMistakes}
          </p>
          <Link
            href="/mistakes"
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            Перейти к ошибкам
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Adaptive Difficulty Status */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <Sparkle className="h-5 w-5" weight="fill" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-primary">
                  Адаптивная сложность
                </p>
                <Badge variant="accent">
                  {formatDifficultyLabel(
                    data?.adaptive.recommendedDifficulty ?? "middle"
                  )}
                </Badge>
              </div>
              <p className="mt-0.5 text-xs text-secondary">
                {data?.adaptive.reason ??
                  "Пройдите хотя бы 1–2 тренировки, чтобы система автоматически откалибровала сложность."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/sales"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-medium text-accent-fg hover:bg-accent-hover"
            >
              Тренировать продажи
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/plan"
              className="inline-flex h-9 items-center rounded-xl border border-border bg-surface px-3.5 text-xs font-medium text-primary hover:bg-subtle"
            >
              План обучения
            </Link>
          </div>
        </div>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Динамика баллов</CardTitle>
            <CardDescription>
              Изменение результата по последним завершённым тренировкам
            </CardDescription>
          </CardHeader>
          <CardContent>
            {scoreHistory.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border text-sm text-secondary">
                Завершите первую тренировку, чтобы увидеть график динамики.
              </div>
            ) : (
              <div className="h-64 w-full">
                {mounted && (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={scoreHistory}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="score"
                        name="Балл"
                        stroke="#2563eb"
                        fill="#3b82f6"
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Средний балл по методикам и направлениям</CardTitle>
            <CardDescription>
              Сильные зоны и темы, требующие дополнительной практики
            </CardDescription>
          </CardHeader>
          <CardContent>
            {skillBreakdown.length === 0 ? (
              <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-border text-sm text-secondary">
                Недостаточно данных по навыкам — пройдите тренировку в любом тренажёре.
              </div>
            ) : (
              <div className="h-64 w-full">
                {mounted && (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={skillBreakdown}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar
                        dataKey="avgScore"
                        name="Средний балл"
                        fill="#2563eb"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
