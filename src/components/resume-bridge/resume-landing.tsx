"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  TelegramLogo,
  ArrowRight,
  CheckCircle,
} from "@phosphor-icons/react";
import { INTERVIEW_FORMATS } from "@/data/interview-domains";
import type { InterviewFormat } from "@/types/training";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScoreRing } from "@/components/ui/score-ring";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

interface ResumeInvitePayload {
  shortCode: string;
  jobTitle: string;
  matchPercent: number;
  missingSkills: string[];
  vacancyDescription: string;
  candidateName: string | null;
  telegramUrl: string | null;
}

export function ResumeLanding({ code }: { code: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [invite, setInvite] = React.useState<ResumeInvitePayload | null>(null);
  const [selectedSkills, setSelectedSkills] = React.useState<string[]>([]);
  const [format, setFormat] = React.useState<InterviewFormat>("live_interview");
  const [starting, setStarting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/v1/resume-bridge/${encodeURIComponent(code)}`)
      .then(async (res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setInvite(data);
          setSelectedSkills(data.missingSkills ?? []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [code]);

  const toggleSkill = (skill: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
    );
  };

  const handleStart = async () => {
    if (!invite) return;
    setStarting(true);
    try {
      const res = await fetch(
        `/api/v1/resume-bridge/${encodeURIComponent(code)}/start`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            focusSkills:
              selectedSkills.length > 0 ? selectedSkills : invite.missingSkills,
            format,
          }),
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(
          data?.message ?? "Не удалось запустить тренировку по вакансии.",
          "error"
        );
        return;
      }
      router.push(`/session/${data.session.id}`);
    } catch {
      notify("Ошибка сети при старте тренировки.", "error");
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-6">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (!invite) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <p className="text-base font-semibold text-primary">
          Ссылка приглашения не найдена или устарела
        </p>
        <p className="mt-1 text-xs text-secondary">
          Вы можете вставить описание вакансии вручную в тренажёре собеседований.
        </p>
        <Button className="mt-4" onClick={() => router.push("/interview?tab=vacancy")}>
          Перейти к разбору вакансии
        </Button>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <Card className="p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent">Из конструктора резюме</Badge>
              <Badge variant="outline" className="font-mono">
                #{invite.shortCode}
              </Badge>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-primary">
              {invite.candidateName ? `${invite.candidateName}, подготовка на ` : "Подготовка на "}
              {invite.jobTitle}
            </h1>
            <p className="text-sm text-secondary">
              Выявлены недостающие навыки по требованиям вакансии. Выберите пробелы и формат —
              тренажёр начнёт точечную подготовку без лишней воды.
            </p>
          </div>
          <ScoreRing
            score={invite.matchPercent}
            size={96}
            strokeWidth={8}
            label="Совпадение"
          />
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Недостающие навыки (пробелы)</CardTitle>
          <CardDescription>
            Нажмите, чтобы включить или исключить конкретный навык из текущей сессии
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {invite.missingSkills.map((skill) => {
            const active = selectedSkills.includes(skill);
            return (
              <button
                key={skill}
                type="button"
                onClick={() => toggleSkill(skill)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-surface text-secondary hover:text-primary"
                )}
              >
                {active && <CheckCircle className="h-3.5 w-3.5" weight="fill" />}
                {skill}
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Формат тренировки</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {INTERVIEW_FORMATS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormat(f.id)}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors cursor-pointer",
                format === f.id
                  ? "border-accent bg-accent-soft/70"
                  : "border-border bg-surface hover:bg-subtle"
              )}
            >
              <p className="text-xs font-semibold text-primary">{f.title}</p>
              <p className="mt-1 text-[11px] text-secondary line-clamp-2">{f.desc}</p>
            </button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Описание вакансии</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border bg-canvas p-3.5 text-xs leading-relaxed text-secondary">
            {invite.vacancyDescription}
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button size="lg" onClick={() => void handleStart()} isLoading={starting}>
          <Briefcase className="h-4 w-4" weight="bold" />
          Начать веб-тренировку по пробелам
          <ArrowRight className="h-4 w-4" weight="bold" />
        </Button>

        {invite.telegramUrl && (
          <a
            href={invite.telegramUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-surface px-5 text-sm font-medium text-primary hover:bg-subtle"
          >
            <TelegramLogo className="h-4 w-4 text-accent" weight="bold" />
            Открыть в Telegram-боте
          </a>
        )}
      </div>
    </div>
  );
}
