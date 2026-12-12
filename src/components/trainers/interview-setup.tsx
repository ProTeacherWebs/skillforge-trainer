"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  ArrowRight,
  Timer,
  Sparkle,
  FileText,
  CheckCircle,
} from "@phosphor-icons/react";
import {
  INTERVIEW_DOMAINS,
  INTERVIEW_DIFFICULTIES,
  INTERVIEW_FORMATS,
} from "@/data/interview-domains";
import type {
  CustomScenarioDTO,
  DifficultyLevel,
  InterviewFormat,
} from "@/types/training";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { cn, formatDifficultyLabel } from "@/lib/utils";

interface InterviewSetupProps {
  initialTab?: string;
  initialFormat?: string;
  initialDomain?: string;
  initialScenarioId?: string;
}

export function InterviewSetup({
  initialTab,
  initialFormat,
  initialDomain,
  initialScenarioId,
}: InterviewSetupProps) {
  const router = useRouter();
  const { notify } = useToast();

  const [modeTab, setModeTab] = React.useState<string>(
    initialTab === "vacancy" || initialTab === "scenario" ? initialTab : "domain"
  );
  const [domainId, setDomainId] = React.useState<string>(
    INTERVIEW_DOMAINS.some((d) => d.id === initialDomain)
      ? (initialDomain as string)
      : INTERVIEW_DOMAINS[0].id
  );
  const activeDomain =
    INTERVIEW_DOMAINS.find((d) => d.id === domainId) ?? INTERVIEW_DOMAINS[0];

  const [specialization, setSpecialization] = React.useState<string>(
    activeDomain.specializations[0]
  );
  const [difficulty, setDifficulty] = React.useState<DifficultyLevel | "adaptive">("adaptive");
  const [format, setFormat] = React.useState<InterviewFormat>(
    INTERVIEW_FORMATS.some((f) => f.id === initialFormat)
      ? (initialFormat as InterviewFormat)
      : "live_interview"
  );

  const [vacancyRole, setVacancyRole] = React.useState("");
  const [vacancyText, setVacancyText] = React.useState("");
  const [scenarios, setScenarios] = React.useState<CustomScenarioDTO[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = React.useState(
    initialScenarioId ?? ""
  );
  const [isExamMode, setIsExamMode] = React.useState(false);
  const [examMinutes, setExamMinutes] = React.useState(20);
  const [starting, setStarting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/scenarios?direction=interview")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.scenarios)) {
          setScenarios(data.scenarios);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleDomainChange = (nextDomainId: string) => {
    setDomainId(nextDomainId);
    const found = INTERVIEW_DOMAINS.find((d) => d.id === nextDomainId);
    if (found) {
      setSpecialization(found.specializations[0]);
    }
  };

  const handleStart = async () => {
    if (modeTab === "vacancy" && vacancyText.trim().length < 20) {
      notify("Вставьте описание вакансии (минимум 20 символов).", "error");
      return;
    }
    if (modeTab === "scenario" && !selectedScenarioId) {
      notify("Выберите сохранённый сценарий или создайте новый.", "error");
      return;
    }

    setStarting(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          direction: "interview",
          format,
          domain: activeDomain.title,
          specialization:
            modeTab === "vacancy" && vacancyRole.trim()
              ? vacancyRole.trim()
              : specialization,
          vacancyText: modeTab === "vacancy" ? vacancyText.trim() : null,
          customScenarioId: modeTab === "scenario" ? selectedScenarioId : null,
          difficulty: difficulty === "adaptive" ? "middle" : difficulty,
          isAdaptive: difficulty === "adaptive",
          isExamMode,
          examDurationSec: isExamMode ? examMinutes * 60 : null,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(
          data?.message ??
            "Не удалось запустить собеседование. Проверьте БД и AI-ключи.",
          "error"
        );
        return;
      }
      router.push(`/session/${data.session.id}`);
    } catch {
      notify("Ошибка сети при создании сессии.", "error");
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="space-y-6 xl:col-span-8">
        <Tabs
          value={modeTab}
          onChange={setModeTab}
          items={[
            { value: "domain", label: "По направлению и специализации" },
            { value: "vacancy", label: "По конкретной вакансии" },
            { value: "scenario", label: "Мои сценарии", badge: scenarios.length },
          ]}
        />

        {modeTab === "domain" && (
          <Card>
            <CardHeader>
              <CardTitle>1. Направление и специализация</CardTitle>
              <CardDescription>
                Выберите профиль, под который AI подберёт вопросы и практические задачи
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Профессиональное направление"
                value={domainId}
                onChange={(e) => handleDomainChange(e.target.value)}
                options={INTERVIEW_DOMAINS.map((d) => ({
                  value: d.id,
                  label: d.title,
                }))}
              />
              <Select
                label="Специализация"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                options={activeDomain.specializations.map((sp) => ({
                  value: sp,
                  label: sp,
                }))}
              />
            </CardContent>
          </Card>
        )}

        {modeTab === "vacancy" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-accent" />
                1. Разбор конкретной вакансии
              </CardTitle>
              <CardDescription>
                AI проанализирует требования, стек и сформулирует индивидуальное собеседование под эту роль
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Название должности (необязательно)"
                placeholder="Например: Senior React / Next.js разработчик"
                value={vacancyRole}
                onChange={(e) => setVacancyRole(e.target.value)}
              />
              <Textarea
                label="Текст вакансии"
                rows={7}
                placeholder="Вставьте описание обязанностей, требований к опыту, стека технологий и условий из вакансии..."
                value={vacancyText}
                onChange={(e) => setVacancyText(e.target.value)}
              />
            </CardContent>
          </Card>
        )}

        {modeTab === "scenario" && (
          <Card>
            <CardHeader>
              <CardTitle>1. Запуск из сохранённых сценариев</CardTitle>
              <CardDescription>
                Используйте подготовленный шаблон собеседования или создайте новый
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {scenarios.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-6 text-center">
                  <p className="text-sm text-secondary">
                    У вас пока нет сохранённых сценариев собеседований.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3"
                    onClick={() => router.push("/scenarios")}
                  >
                    Создать сценарий
                  </Button>
                </div>
              ) : (
                <Select
                  label="Выберите сценарий"
                  value={selectedScenarioId}
                  onChange={(e) => setSelectedScenarioId(e.target.value)}
                  options={[
                    { value: "", label: "— Выберите сценарий —" },
                    ...scenarios.map((s) => ({
                      value: s.id,
                      label: `${s.title} (${s.difficulty})`,
                    })),
                  ]}
                />
              )}
            </CardContent>
          </Card>
        )}

        {/* Format Selection (5 Formats) */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>2. Формат тренировки</CardTitle>
                <CardDescription>
                  Пять режимов от квиза до отладки дефектов и живой симуляции
                </CardDescription>
              </div>
              <Badge variant="accent">5 форматов</Badge>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {INTERVIEW_FORMATS.map((f) => {
              const selected = f.id === format;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormat(f.id)}
                  className={cn(
                    "flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                    selected
                      ? "border-accent bg-accent-soft/70"
                      : "border-border bg-surface hover:bg-subtle"
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-primary">
                      {f.title}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={selected ? "accent" : "default"}>
                        {f.tag}
                      </Badge>
                      {selected && (
                        <CheckCircle className="h-4 w-4 text-accent" weight="fill" />
                      )}
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-secondary">
                    {f.desc}
                  </p>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Difficulty & Exam Mode */}
        <Card>
          <CardHeader>
            <CardTitle>3. Сложность и режим экзамена</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
              <button
                type="button"
                onClick={() => setDifficulty("adaptive")}
                className={cn(
                  "rounded-xl border p-3 text-left transition-colors cursor-pointer",
                  difficulty === "adaptive"
                    ? "border-accent bg-accent-soft/70"
                    : "border-border bg-surface hover:bg-subtle"
                )}
              >
                <span className="flex items-center gap-1 text-xs font-semibold text-accent">
                  <Sparkle className="h-3.5 w-3.5" weight="fill" />
                  Адаптивный
                </span>
                <p className="mt-1 text-[11px] text-secondary">
                  По вашим прошлым оценкам
                </p>
              </button>
              {INTERVIEW_DIFFICULTIES.map((lvl) => {
                const selected = difficulty === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setDifficulty(lvl.id)}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-accent bg-accent-soft/70"
                        : "border-border bg-surface hover:bg-subtle"
                    )}
                  >
                    <p className="text-xs font-semibold text-primary">{lvl.title}</p>
                    <p className="mt-1 text-[11px] text-secondary line-clamp-2">
                      {lvl.desc}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-subtle/50 p-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Timer className="mt-0.5 h-5 w-5 shrink-0 text-warning" weight="bold" />
                <div>
                  <p className="text-sm font-semibold text-primary">
                    Режим экзамена
                  </p>
                  <p className="text-xs text-secondary">
                    Таймер обратного отсчёта, без подсказок и с разбором только после завершения
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {isExamMode && (
                  <select
                    aria-label="Длительность экзамена"
                    value={examMinutes}
                    onChange={(e) => setExamMinutes(Number(e.target.value))}
                    className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-mono text-primary"
                  >
                    <option value={10}>10 мин</option>
                    <option value={15}>15 мин</option>
                    <option value={20}>20 мин</option>
                    <option value={30}>30 мин</option>
                  </select>
                )}
                <button
                  type="button"
                  role="switch"
                  aria-checked={isExamMode}
                  onClick={() => setIsExamMode((v) => !v)}
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 rounded-full border transition-colors cursor-pointer",
                    isExamMode ? "bg-accent border-accent" : "bg-border border-border-strong"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform",
                      isExamMode ? "translate-x-5" : "translate-x-0"
                    )}
                  />
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Summary Card */}
      <div className="xl:col-span-4">
        <Card className="sticky top-20">
          <CardHeader>
            <Badge variant="accent" className="w-fit">
              Параметры интервью
            </Badge>
            <CardTitle className="pt-1 text-lg">
              {modeTab === "vacancy"
                ? vacancyRole.trim() || "Индивидуально по вакансии"
                : specialization}
            </CardTitle>
            <CardDescription>
              {INTERVIEW_FORMATS.find((f) => f.id === format)?.title}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 rounded-xl border border-border bg-canvas p-3.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-secondary">Направление:</span>
                <span className="font-medium text-primary">
                  {modeTab === "vacancy" ? "Из вакансии" : activeDomain.title}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-secondary">Уровень:</span>
                <span className="font-medium text-primary">
                  {formatDifficultyLabel(difficulty)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-secondary">Формат:</span>
                <span className="font-medium text-primary">
                  {INTERVIEW_FORMATS.find((f) => f.id === format)?.tag}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-secondary">Экзамен:</span>
                <span className="font-medium text-primary">
                  {isExamMode ? `${examMinutes} мин, без подсказок` : "Выключен"}
                </span>
              </div>
            </div>

            <Button
              size="lg"
              className="w-full"
              onClick={handleStart}
              isLoading={starting}
            >
              <Briefcase className="h-4 w-4" weight="bold" />
              Начать собеседование
              <ArrowRight className="h-4 w-4" weight="bold" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
