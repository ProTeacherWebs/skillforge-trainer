"use client";

import * as React from "react";
import Link from "next/link";
import {
  Path,
  Sparkle,
  CheckCircle,
  Circle,
  ArrowRight,
} from "@phosphor-icons/react";
import type { LearningPlanDTO, LearningPlanModule } from "@/types/training";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";

export default function LearningPlanPage() {
  const { notify } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [generating, setGenerating] = React.useState(false);
  const [plan, setPlan] = React.useState<LearningPlanDTO | null>(null);
  const [goal, setGoal] = React.useState(
    "Уверенно закрывать возражения B2B-клиентов и пройти собеседование на уровень Middle+"
  );
  const [direction, setDirection] = React.useState<"both" | "sales" | "interview">("both");

  React.useEffect(() => {
    let active = true;
    fetch("/api/learning-plan")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.plan) {
          setPlan(data.plan);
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

  const handleGenerate = async () => {
    if (!goal.trim()) {
      notify("Укажите цель обучения.", "error");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/learning-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal: goal.trim(), direction }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(
          data?.message ?? "Не удалось сформировать план обучения с AI.",
          "error"
        );
        return;
      }
      setPlan(data.plan);
      notify("Персональный план обучения обновлён.", "success");
    } catch {
      notify("Ошибка сети при генерации плана.", "error");
    } finally {
      setGenerating(false);
    }
  };

  const toggleModule = async (mod: LearningPlanModule) => {
    if (!plan) return;
    const updatedModules = plan.modules.map((m) =>
      m.id === mod.id ? { ...m, completed: !m.completed } : m
    );
    setPlan({ ...plan, modules: updatedModules });

    try {
      const res = await fetch(`/api/learning-plan/${plan.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleId: mod.id, completed: !mod.completed }),
      });
      if (!res.ok) {
        notify("Не удалось сохранить прогресс модуля.", "error");
      }
    } catch {
      notify("Ошибка сети при обновлении плана.", "error");
    }
  };

  const completedCount = plan
    ? plan.modules.filter((m) => m.completed).length
    : 0;
  const totalCount = plan ? plan.modules.length : 0;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Персональный план обучения
        </h1>
        <p className="text-sm text-secondary">
          AI учитывает вашу цель, историю тренировок и открытые ошибки, формируя пошаговый маршрут
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkle className="h-4 w-4 text-accent" weight="fill" />
            Сформировать или пересобрать план с AI
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-6">
            <Input
              label="Ваша цель"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="Например: освоить PAS/SPIN и подготовиться к собеседованию Senior Frontend"
            />
          </div>
          <div className="md:col-span-3">
            <Select
              label="Фокус"
              value={direction}
              onChange={(e) =>
                setDirection(e.target.value as "both" | "sales" | "interview")
              }
              options={[
                { value: "both", label: "Продажи + Собеседования" },
                { value: "sales", label: "Только продажи и маркетинг" },
                { value: "interview", label: "Только собеседования" },
              ]}
            />
          </div>
          <div className="md:col-span-3">
            <Button
              className="w-full"
              onClick={() => void handleGenerate()}
              isLoading={generating}
            >
              <Path className="h-4 w-4" weight="bold" />
              Сгенерировать план
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : !plan ? (
        <Card className="p-8 text-center">
          <Path className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-2 text-sm font-semibold text-primary">
            План обучения ещё не создан
          </p>
          <p className="mt-1 text-xs text-secondary">
            Укажите цель выше и нажмите «Сгенерировать план», чтобы AI составил персональный маршрут.
          </p>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-lg">{plan.title}</CardTitle>
                <CardDescription>Цель: {plan.goal}</CardDescription>
              </div>
              <div className="text-right">
                <span className="font-mono text-sm font-semibold text-primary">
                  {completedCount} / {totalCount} модулей ({progressPct}%)
                </span>
              </div>
            </div>
            <ProgressBar value={progressPct} tone="success" className="mt-2" />
          </CardHeader>
          <CardContent className="space-y-3">
            {plan.modules.map((mod) => {
              const launchHref =
                mod.direction === "sales"
                  ? `/sales${mod.methodology ? `?methodology=${mod.methodology}` : ""}`
                  : `/interview${mod.format ? `?format=${mod.format}` : ""}`;

              return (
                <div
                  key={mod.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-canvas p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => void toggleModule(mod)}
                      aria-label="Переключить статус модуля"
                      className="mt-0.5 text-accent cursor-pointer"
                    >
                      {mod.completed ? (
                        <CheckCircle className="h-5 w-5 text-success" weight="fill" />
                      ) : (
                        <Circle className="h-5 w-5 text-muted" />
                      )}
                    </button>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-semibold ${mod.completed ? "line-through text-muted" : "text-primary"}`}
                        >
                          {mod.title}
                        </span>
                        <Badge
                          variant={
                            mod.priority === "high"
                              ? "danger"
                              : mod.priority === "medium"
                                ? "warning"
                                : "default"
                          }
                        >
                          {mod.priority === "high"
                            ? "Высокий приоритет"
                            : mod.priority === "medium"
                              ? "Средний"
                              : "Базовый"}
                        </Badge>
                      </div>
                      <p className="text-xs text-secondary">{mod.description}</p>
                    </div>
                  </div>
                  <Link
                    href={launchHref}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:bg-subtle"
                  >
                    Тренировать
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
