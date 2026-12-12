"use client";

import * as React from "react";
import Link from "next/link";
import {
  ClockCounterClockwise,
  ArrowRight,
  Timer,
  TelegramLogo,
  Globe,
} from "@phosphor-icons/react";
import type { TrainingSessionDTO } from "@/types/training";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatDifficultyLabel,
  formatRuDate,
  getScoreColorClass,
} from "@/lib/utils";

export default function HistoryPage() {
  const [loading, setLoading] = React.useState(true);
  const [sessions, setSessions] = React.useState<TrainingSessionDTO[]>([]);
  const [direction, setDirection] = React.useState<string>("all");
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    let active = true;
    fetch("/api/sessions")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.sessions)) {
          setSessions(data.sessions);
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

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      if (direction !== "all" && s.direction !== direction) return false;
      if (!q) return true;
      const haystack = [
        s.methodology,
        s.businessSphere,
        s.domain,
        s.specialization,
        s.format,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [sessions, direction, query]);

  return (
    <div className="space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          История тренировок
        </h1>
        <p className="text-sm text-secondary">
          Все веб-сессии и тренировки из Telegram-бота с полным разбором ответов
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Input
            placeholder="Поиск по методике, специализации или сфере..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Select
          value={direction}
          onChange={(e) => setDirection(e.target.value)}
          options={[
            { value: "all", label: "Все направления" },
            { value: "sales", label: "Продажи и маркетинг" },
            { value: "interview", label: "Собеседования" },
          ]}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <ClockCounterClockwise className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-2 text-sm font-semibold text-primary">
            Тренировок пока нет
          </p>
          <p className="mt-1 text-xs text-secondary">
            Начните сессию в разделе «Продажи и маркетинг» или «Собеседования».
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              href="/sales"
              className="rounded-xl bg-accent px-4 py-2 text-xs font-medium text-accent-fg"
            >
              Тренажёр продаж
            </Link>
            <Link
              href="/interview"
              className="rounded-xl border border-border bg-surface px-4 py-2 text-xs font-medium text-primary"
            >
              Собеседования
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <Link key={s.id} href={`/session/${s.id}`} className="block">
              <Card className="flex flex-col justify-between gap-4 p-4 transition-colors hover:border-accent sm:flex-row sm:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent">
                      {s.direction === "sales" ? "Продажи" : "Собеседование"}
                    </Badge>
                    {s.methodology && (
                      <Badge variant="outline" className="font-mono">
                        {s.methodology}
                      </Badge>
                    )}
                    {s.isExamMode && (
                      <Badge variant="warning">
                        <Timer className="h-3 w-3" />
                        Экзамен
                      </Badge>
                    )}
                    <Badge variant="default">
                      {s.source === "telegram" ? (
                        <>
                          <TelegramLogo className="h-3 w-3" />
                          Telegram
                        </>
                      ) : (
                        <>
                          <Globe className="h-3 w-3" />
                          Веб
                        </>
                      )}
                    </Badge>
                    <Badge variant={s.status === "completed" ? "success" : "default"}>
                      {s.status === "completed" ? "Завершена" : "Активна"}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-primary">
                    {s.direction === "sales"
                      ? `${s.methodology ?? "Продажи"} — ${s.businessSphere ?? "Бизнес"}`
                      : `${s.specialization ?? s.domain ?? "Собеседование"}`}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-secondary">
                    <span>{formatRuDate(s.createdAt)}</span>
                    <span>
                      Уровень:{" "}
                      <span className="font-medium text-primary">
                        {formatDifficultyLabel(s.difficulty)}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  {s.totalScore !== null ? (
                    <div className="text-right">
                      <span
                        className={`font-mono text-2xl font-bold ${getScoreColorClass(s.totalScore)}`}
                      >
                        {s.totalScore}
                      </span>
                      <span className="font-mono text-xs text-muted">/100</span>
                    </div>
                  ) : (
                    <span className="text-xs text-muted">В процессе</span>
                  )}
                  <ArrowRight className="h-4 w-4 text-muted" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
