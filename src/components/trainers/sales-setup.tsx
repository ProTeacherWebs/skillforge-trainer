"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Target,
  ArrowRight,
  Timer,
  SlidersHorizontal,
  Sparkle,
  UserFocus,
  CheckCircle,
} from "@phosphor-icons/react";
import {
  SALES_METHODOLOGIES,
  BUSINESS_SPHERES,
  SALES_FORMATS,
  CLIENT_PERSONAS,
} from "@/data/methodologies";
import type {
  ClientPersona,
  CustomScenarioDTO,
  DifficultyLevel,
  SalesFormat,
  SalesMethodologyCode,
} from "@/types/training";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

interface SalesSetupProps {
  initialMethodology?: string;
  initialScenarioId?: string;
}

export function SalesSetup({
  initialMethodology,
  initialScenarioId,
}: SalesSetupProps) {
  const router = useRouter();
  const { notify } = useToast();

  const defaultMethod = SALES_METHODOLOGIES.some((m) => m.code === initialMethodology)
    ? (initialMethodology as SalesMethodologyCode)
    : "PAS";

  const [methodology, setMethodology] = React.useState<SalesMethodologyCode>(defaultMethod);
  const [sphere, setSphere] = React.useState<string>(BUSINESS_SPHERES[0]);
  const [customSphere, setCustomSphere] = React.useState("");
  const [difficulty, setDifficulty] = React.useState<DifficultyLevel | "adaptive">("adaptive");
  const [format, setFormat] = React.useState<SalesFormat>("client_simulation");
  const [persona, setPersona] = React.useState<ClientPersona>("skeptical");
  const [isExamMode, setIsExamMode] = React.useState(false);
  const [examMinutes, setExamMinutes] = React.useState(15);
  const [scenarios, setScenarios] = React.useState<CustomScenarioDTO[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = React.useState<string>(
    initialScenarioId ?? ""
  );
  const [starting, setStarting] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    fetch("/api/scenarios?direction=sales")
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

  const activeMethodology = React.useMemo(
    () => SALES_METHODOLOGIES.find((m) => m.code === methodology) ?? SALES_METHODOLOGIES[0],
    [methodology]
  );

  const handleStart = async () => {
    setStarting(true);
    try {
      const effectiveSphere =
        sphere === "__custom__" ? customSphere.trim() || "B2B-услуги" : sphere;

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          direction: "sales",
          methodology,
          businessSphere: effectiveSphere,
          format,
          clientPersona: persona,
          difficulty: difficulty === "adaptive" ? "middle" : difficulty,
          isAdaptive: difficulty === "adaptive",
          isExamMode,
          examDurationSec: isExamMode ? examMinutes * 60 : null,
          customScenarioId: selectedScenarioId || null,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(
          data?.message ??
            "Не удалось создать тренировку. Проверьте подключение БД и AI-ключа.",
          "error"
        );
        return;
      }
      router.push(`/session/${data.session.id}`);
    } catch {
      notify("Ошибка сети при запуске тренировки.", "error");
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div className="space-y-6 xl:col-span-8">
        {/* Step 1: 12 Methodologies */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle>1. Выберите методику продаж или маркетинга</CardTitle>
                <CardDescription>
                  AI проверит соблюдение каждого шага формулы и покажет улучшенный вариант ответа
                </CardDescription>
              </div>
              <Badge variant="accent">12 методик</Badge>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {SALES_METHODOLOGIES.map((item) => {
              const selected = item.code === methodology;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setMethodology(item.code)}
                  className={cn(
                    "flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                    selected
                      ? "border-accent bg-accent-soft/70"
                      : "border-border bg-surface hover:bg-subtle"
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-mono text-sm font-bold text-primary">
                      {item.code}
                    </span>
                    {selected && (
                      <CheckCircle className="h-4 w-4 text-accent" weight="fill" />
                    )}
                  </div>
                  <span className="text-xs font-medium text-primary line-clamp-1">
                    {item.expansion}
                  </span>
                  <span className="text-[11px] leading-snug text-secondary line-clamp-2">
                    {item.shortDesc}
                  </span>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Step 2: Format & Persona */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>2. Формат тренировки</CardTitle>
              <CardDescription>Определите сценарий взаимодействия</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {SALES_FORMATS.map((f) => {
                const selected = f.id === format;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={cn(
                      "w-full rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-accent bg-accent-soft/70"
                        : "border-border bg-surface hover:bg-subtle"
                    )}
                  >
                    <p className="text-sm font-semibold text-primary">{f.title}</p>
                    <p className="mt-0.5 text-xs text-secondary">{f.desc}</p>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserFocus className="h-4 w-4 text-accent" />
                3. Характер клиента
              </CardTitle>
              <CardDescription>Тон и сопротивление AI-собеседника</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {CLIENT_PERSONAS.map((p) => {
                const selected = p.id === persona;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPersona(p.id)}
                    className={cn(
                      "w-full rounded-xl border p-3 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-accent bg-accent-soft/70"
                        : "border-border bg-surface hover:bg-subtle"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-primary">
                        {p.title}
                      </span>
                      <Badge variant={selected ? "accent" : "default"}>
                        {p.badge}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-secondary">{p.desc}</p>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* Step 3: Business Sphere, Difficulty, Custom Scenario, Exam */}
        <Card>
          <CardHeader>
            <CardTitle>4. Сфера бизнеса, сложность и свой сценарий</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Сфера бизнеса"
              value={sphere}
              onChange={(e) => setSphere(e.target.value)}
              options={[
                ...BUSINESS_SPHERES.map((s) => ({ value: s, label: s })),
                { value: "__custom__", label: "Указать свою сферу..." },
              ]}
            />

            <Select
              label="Уровень сложности"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as DifficultyLevel | "adaptive")
              }
              options={[
                { value: "adaptive", label: "Адаптивный (под ваши баллы)" },
                { value: "junior", label: "Junior — базовые сценарии" },
                { value: "middle", label: "Middle — типовой B2B/B2C" },
                { value: "senior", label: "Senior — сложные ЛПР и чеки" },
              ]}
            />

            {sphere === "__custom__" && (
              <div className="sm:col-span-2">
                <Input
                  label="Своя сфера бизнеса"
                  placeholder="Например: Промышленное оборудование для агросектора"
                  value={customSphere}
                  onChange={(e) => setCustomSphere(e.target.value)}
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <Select
                label="Собственный сценарий (необязательно)"
                value={selectedScenarioId}
                onChange={(e) => setSelectedScenarioId(e.target.value)}
                options={[
                  { value: "", label: "Сгенерировать новый кейс по параметрам" },
                  ...scenarios.map((sc) => ({
                    value: sc.id,
                    label: `${sc.title}${sc.methodology ? ` (${sc.methodology})` : ""}`,
                  })),
                ]}
              />
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-subtle/50 p-4 sm:col-span-2 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Timer className="mt-0.5 h-5 w-5 shrink-0 text-warning" weight="bold" />
                <div>
                  <p className="text-sm font-semibold text-primary">
                    Режим экзамена
                  </p>
                  <p className="text-xs text-secondary">
                    Таймер обратного отсчёта, без подсказок и промежуточных оценок до финала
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

      {/* Right Sidebar: Methodology Brief & Launch */}
      <div className="space-y-4 xl:col-span-4">
        <Card className="sticky top-20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <Badge variant="accent" className="font-mono">
                {activeMethodology.code}
              </Badge>
              {difficulty === "adaptive" && (
                <Badge variant="outline">
                  <Sparkle className="h-3 w-3" />
                  Адаптивная сложность
                </Badge>
              )}
            </div>
            <CardTitle className="pt-1 text-lg">{activeMethodology.name}</CardTitle>
            <CardDescription>{activeMethodology.bestFor}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Шаги оценки AI
              </p>
              <div className="space-y-2">
                {activeMethodology.steps.map((step) => (
                  <div
                    key={step.key}
                    className="rounded-xl border border-border bg-canvas p-2.5"
                  >
                    <p className="text-xs font-semibold text-primary">{step.name}</p>
                    <p className="mt-0.5 text-[11px] text-secondary">
                      {step.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-subtle/60 p-3 text-xs space-y-1">
              <p className="font-semibold text-primary">Параметры запуска</p>
              <p className="text-secondary">
                Формат: <span className="text-primary">{SALES_FORMATS.find((f) => f.id === format)?.title}</span>
              </p>
              <p className="text-secondary">
                Клиент: <span className="text-primary">{CLIENT_PERSONAS.find((p) => p.id === persona)?.title}</span>
              </p>
              <p className="text-secondary">
                Сфера:{" "}
                <span className="text-primary">
                  {sphere === "__custom__" ? customSphere || "Своя сфера" : sphere}
                </span>
              </p>
            </div>

            <Button
              size="lg"
              className="w-full"
              onClick={handleStart}
              isLoading={starting}
            >
              <Target className="h-4 w-4" weight="bold" />
              Начать тренировку
              <ArrowRight className="h-4 w-4" weight="bold" />
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => router.push("/scenarios")}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Создать или изменить свой сценарий
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
