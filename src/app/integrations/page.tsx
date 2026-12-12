"use client";

import * as React from "react";
import Link from "next/link";
import {
  TelegramLogo,
  PlugsConnected,
  Copy,
  ArrowSquareOut,
  CheckCircle,
} from "@phosphor-icons/react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";

interface BridgeResult {
  code: string;
  webUrl: string;
  telegramUrl: string | null;
  jobTitle: string;
  matchPercent: number;
  missingSkills: string[];
}

export default function IntegrationsPage() {
  const { notify } = useToast();
  const [jobTitle, setJobTitle] = React.useState("Senior Frontend Engineer (Next.js)");
  const [matchPercent, setMatchPercent] = React.useState("68");
  const [missingSkillsText, setMissingSkillsText] = React.useState(
    "Next.js App Router, Оптимизация Core Web Vitals, PostgreSQL индексы"
  );
  const [candidateName, setCandidateName] = React.useState("Анна");
  const [vacancyDescription, setVacancyDescription] = React.useState(
    "Ищем Senior Frontend Engineer для развития SaaS-платформы на Next.js App Router, TypeScript и PostgreSQL. Задачи: проектирование интерактивных интерфейсов, оптимизация LCP/INP, code review."
  );
  const [submitting, setSubmitting] = React.useState(false);
  const [result, setResult] = React.useState<BridgeResult | null>(null);
  const [webhookStatus, setWebhookStatus] = React.useState<string | null>(null);
  const [settingWebhook, setSettingWebhook] = React.useState(false);

  const handleTestBridge = async (e: React.FormEvent) => {
    e.preventDefault();
    const skills = missingSkillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (skills.length === 0) {
      notify("Укажите хотя бы один недостающий навык.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/resume-bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: jobTitle.trim(),
          matchPercent: Number(matchPercent) || 0,
          missingSkills: skills,
          vacancyDescription: vacancyDescription.trim(),
          candidateName: candidateName.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.message ?? "Ошибка вызова Resume Bridge API.", "error");
        return;
      }
      setResult(data);
      notify("Короткие ссылки сгенерированы!", "success");
    } catch {
      notify("Ошибка сети.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetupWebhook = async () => {
    setSettingWebhook(true);
    try {
      const res = await fetch("/api/telegram/setup", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.message ?? "Не удалось настроить webhook.", "error");
        return;
      }
      setWebhookStatus(data.message ?? "Webhook зарегистрирован.");
      notify("Telegram webhook обновлён.", "success");
    } catch {
      notify("Ошибка сети при настройке webhook.", "error");
    } finally {
      setSettingWebhook(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Telegram-бот и открытое API конструктора резюме
        </h1>
        <p className="text-sm text-secondary">
          Интерактивный бот без текстовых команд и CORS-эндпоинт для мгновенного старта тренировок по пробелам резюме
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Telegram Bot Card */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <TelegramLogo className="h-5 w-5" weight="bold" />
              </div>
              <Badge variant="accent">Webhook + Polling</Badge>
            </div>
            <CardTitle className="pt-2">Встроенный Telegram-бот</CardTitle>
            <CardDescription>
              Полное управление через inline-кнопки без текстовых команд
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs text-secondary">
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                <span>Выбор направления (Продажи / Собеседование) или своей темы</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                <span>Выбор конкретной методики или навыка по кнопкам</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                <span>Кнопки «Подсказка», «Следующий вопрос» и «Завершить с итогами»</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-success" weight="fill" />
                <span>Поддержка голосовых сообщений и глубоких ссылок из конструктора резюме</span>
              </li>
            </ul>

            <div className="rounded-xl border border-border bg-canvas p-3 space-y-1.5">
              <p className="font-semibold text-primary">Локальный запуск и Vercel:</p>
              <p>
                Локально: <code className="font-mono text-primary">npm run bot:dev</code>
              </p>
              <p>
                На Vercel: маршрут{" "}
                <code className="font-mono text-primary">POST /api/telegram/webhook</code>
              </p>
            </div>

            <Button
              variant="outline"
              className="w-full"
              onClick={() => void handleSetupWebhook()}
              isLoading={settingWebhook}
            >
              Зарегистрировать Webhook на текущий URL
            </Button>

            {webhookStatus && (
              <p className="rounded-lg border border-border bg-subtle p-2.5 text-xs text-primary">
                {webhookStatus}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Open API Playground */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-subtle text-primary">
                <PlugsConnected className="h-5 w-5" weight="bold" />
              </div>
              <Badge variant="outline" className="font-mono">
                POST /api/v1/resume-bridge
              </Badge>
            </div>
            <CardTitle className="pt-2">
              Песочница API для внешнего конструктора резюме
            </CardTitle>
            <CardDescription>
              Протестируйте создание короткой персональной ссылки по вакансии и пробелам кандидата
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleTestBridge} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Input
                    label="Должность (jobTitle)"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    required
                  />
                </div>
                <Input
                  label="Совпадение % (matchPercent)"
                  type="number"
                  min={0}
                  max={100}
                  value={matchPercent}
                  onChange={(e) => setMatchPercent(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Имя кандидата (опционально)"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                />
                <Input
                  label="Недостающие навыки (через запятую)"
                  value={missingSkillsText}
                  onChange={(e) => setMissingSkillsText(e.target.value)}
                  required
                />
              </div>

              <Textarea
                label="Описание вакансии (vacancyDescription)"
                rows={3}
                value={vacancyDescription}
                onChange={(e) => setVacancyDescription(e.target.value)}
                required
              />

              <Button type="submit" isLoading={submitting}>
                Выполнить POST /api/v1/resume-bridge
              </Button>
            </form>

            {result && (
              <div className="space-y-2.5 rounded-xl border border-accent/30 bg-accent-soft/30 p-4 text-xs">
                <p className="font-semibold text-primary">
                  Ссылки созданы (код:{" "}
                  <span className="font-mono">{result.code}</span>)
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2">
                  <span className="truncate font-mono text-primary">
                    {result.webUrl}
                  </span>
                  <div className="flex gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        void navigator.clipboard.writeText(result.webUrl);
                        notify("Веб-ссылка скопирована.", "success");
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Link
                      href={`/r/${result.code}`}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-accent px-2.5 text-xs font-medium text-accent-fg"
                    >
                      Открыть
                      <ArrowSquareOut className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>

                {result.telegramUrl && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2">
                    <span className="truncate font-mono text-primary">
                      {result.telegramUrl}
                    </span>
                    <a
                      href={result.telegramUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-medium text-primary hover:bg-subtle"
                    >
                      Telegram
                      <ArrowSquareOut className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
