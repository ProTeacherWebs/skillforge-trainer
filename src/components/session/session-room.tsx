"use client";

import * as React from "react";
import Link from "next/link";
import {
  PaperPlaneRight,
  Lightbulb,
  FlagCheckered,
  Timer,
  CheckCircle,
  Bug,
  ArrowLeft,
} from "@phosphor-icons/react";
import type {
  TrainingMessageDTO,
  TrainingSessionDTO,
  TurnEvaluation,
} from "@/types/training";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ScoreRing } from "@/components/ui/score-ring";
import { useToast } from "@/components/ui/toast";
import { VoiceInput } from "@/components/session/voice-input";
import { EvaluationPanel } from "@/components/session/evaluation-panel";
import { cn, formatDifficultyLabel, formatDuration } from "@/lib/utils";

interface SessionRoomProps {
  sessionId: string;
}

export function SessionRoom({ sessionId }: SessionRoomProps) {
  const { notify } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [session, setSession] = React.useState<TrainingSessionDTO | null>(null);
  const [messages, setMessages] = React.useState<TrainingMessageDTO[]>([]);
  const [answer, setAnswer] = React.useState("");
  const [bugDetails, setBugDetails] = React.useState("");
  const [bugFixCode, setBugFixCode] = React.useState("");
  const [inputMode, setInputMode] = React.useState<"text" | "voice">("text");
  const [hintText, setHintText] = React.useState<string | null>(null);
  const [selectedEvaluation, setSelectedEvaluation] =
    React.useState<TurnEvaluation | null>(null);
  const [sending, setSending] = React.useState(false);
  const [hintLoading, setHintLoading] = React.useState(false);
  const [finishing, setFinishing] = React.useState(false);
  const [remainingSec, setRemainingSec] = React.useState<number | null>(null);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/sessions/${sessionId}`)
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data?.message ?? "Сессия не найдена или недоступна.");
          return;
        }
        setSession(data.session);
        setMessages(data.messages ?? []);
        const evalMessages = (data.messages ?? []).filter(
          (m: TrainingMessageDTO) => m.evaluation !== null
        );
        if (evalMessages.length > 0) {
          setSelectedEvaluation(evalMessages[evalMessages.length - 1].evaluation);
        }
      })
      .catch(() => {
        if (active) setErrorMsg("Не удалось загрузить данные сессии.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [sessionId]);

  const handleFinish = React.useCallback(async () => {
    if (!session || finishing || session.status === "completed") return;
    setFinishing(true);
    try {
      const res = await fetch(`/api/sessions/${session.id}/finish`, {
        method: "POST",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.message ?? "Не удалось завершить тренировку.", "error");
        return;
      }
      setSession(data.session);
      setMessages(data.messages ?? messages);
      const evalMessages = (data.messages ?? []).filter(
        (m: TrainingMessageDTO) => m.evaluation !== null
      );
      if (evalMessages.length > 0) {
        setSelectedEvaluation(evalMessages[evalMessages.length - 1].evaluation);
      }
      notify("Тренировка завершена. Итоги сформированы.", "success");
    } catch {
      notify("Ошибка сети при завершении сессии.", "error");
    } finally {
      setFinishing(false);
    }
  }, [session, finishing, messages, notify]);

  // Exam timer countdown
  React.useEffect(() => {
    if (
      !session?.isExamMode ||
      session.status !== "active" ||
      !session.examStartedAt ||
      !session.examDurationSec
    ) {
      return;
    }

    const endTime =
      new Date(session.examStartedAt).getTime() + session.examDurationSec * 1000;

    const tick = () => {
      const left = Math.max(0, Math.floor((endTime - Date.now()) / 1000));
      setRemainingSec(left);
      if (left === 0) {
        void handleFinish();
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [session, handleFinish]);

  const lastAssistantMsg = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return messages[i];
    }
    return null;
  }, [messages]);

  const submitAnswer = async (
    textToSend: string,
    mode: "text" | "voice" | "choice",
    choiceIndex?: number
  ) => {
    if (!session || sending || session.status === "completed") return;
    if (!textToSend.trim()) return;

    setSending(true);
    setHintText(null);
    try {
      const res = await fetch(`/api/sessions/${session.id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: textToSend.trim(),
          inputMode: mode,
          choiceIndex,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.message ?? "Ошибка обработки ответа AI.", "error");
        return;
      }

      setSession(data.session);
      setMessages(data.messages ?? []);
      setAnswer("");
      setBugDetails("");
      setBugFixCode("");
      setInputMode("text");

      if (data.evaluation && !session.isExamMode) {
        setSelectedEvaluation(data.evaluation);
      }
    } catch {
      notify("Ошибка сети при отправке ответа.", "error");
    } finally {
      setSending(false);
    }
  };

  const handleHint = async () => {
    if (!session || session.isExamMode || hintLoading) return;
    setHintLoading(true);
    try {
      const res = await fetch(`/api/sessions/${session.id}/hint`, {
        method: "POST",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(data?.message ?? "Подсказка недоступна.", "error");
        return;
      }
      setHintText(data.hint);
    } catch {
      notify("Ошибка получения подсказки.", "error");
    } finally {
      setHintLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
        <div className="lg:col-span-4">
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (errorMsg || !session) {
    return (
      <Card className="p-8 text-center">
        <p className="text-base font-semibold text-primary">
          {errorMsg ?? "Сессия не найдена"}
        </p>
        <p className="mt-1 text-sm text-secondary">
          Создайте новую тренировку в конструкторе продаж или собеседований.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href="/sales"
            className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-accent-fg"
          >
            В тренажёр продаж
          </Link>
          <Link
            href="/interview"
            className="rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-primary"
          >
            К собеседованиям
          </Link>
        </div>
      </Card>
    );
  }

  const isBugFix =
    lastAssistantMsg?.questionPayload?.kind === "bug_fix" &&
    Boolean(lastAssistantMsg.questionPayload.flawedCodeOrSolution);
  const isMcq =
    lastAssistantMsg?.questionPayload?.kind === "mcq" &&
    Array.isArray(lastAssistantMsg.questionPayload.options) &&
    lastAssistantMsg.questionPayload.options.length > 0;
  const isExamLocked = session.isExamMode && session.status === "active";

  return (
    <div className="space-y-5 pb-10">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/history"
            className="inline-flex items-center gap-1 text-xs font-medium text-secondary hover:text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            История
          </Link>
          <span className="text-border">|</span>
          <Badge variant="accent">
            {session.direction === "sales" ? "Продажи" : "Собеседование"}
          </Badge>
          {session.methodology && (
            <Badge variant="outline" className="font-mono">
              {session.methodology}
            </Badge>
          )}
          {session.specialization && (
            <Badge variant="outline">{session.specialization}</Badge>
          )}
          <Badge variant="default">
            {formatDifficultyLabel(session.difficulty)}
          </Badge>
          {session.isExamMode && (
            <Badge variant="warning" className="gap-1.5">
              <Timer className="h-3.5 w-3.5" />
              <span>Экзамен</span>
              {remainingSec !== null && (
                <span className="font-mono">{formatDuration(remainingSec)}</span>
              )}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {session.status === "active" && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleFinish()}
              isLoading={finishing}
            >
              <FlagCheckered className="h-4 w-4" weight="bold" />
              Завершить с итогами
            </Button>
          )}
        </div>
      </div>

      {/* Completed Banner */}
      {session.status === "completed" && session.summary && (
        <Card className="border-accent/30 bg-accent-soft/30">
          <CardContent className="flex flex-col gap-5 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="success">Сессия завершена</Badge>
                {session.summary.adaptiveNote && (
                  <Badge variant="outline">{session.summary.adaptiveNote}</Badge>
                )}
              </div>
              <h2 className="text-lg font-bold text-primary">
                {session.summary.verdict}
              </h2>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/mistakes"
                  className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:bg-subtle"
                >
                  Работа над ошибками
                </Link>
                <Link
                  href="/dashboard"
                  className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-accent-fg hover:bg-accent-hover"
                >
                  В дашборд
                </Link>
              </div>
            </div>
            <ScoreRing
              score={session.totalScore ?? session.summary.overallScore}
              size={96}
              strokeWidth={8}
              label="Итоговый балл"
            />
          </CardContent>
        </Card>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Conversation & Task */}
        <div className="space-y-4 xl:col-span-8">
          <div className="space-y-3">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <Card
                  key={msg.id}
                  className={cn(
                    "p-4 sm:p-5",
                    isUser
                      ? "ml-4 border-accent/30 bg-accent-soft/25 sm:ml-10"
                      : "mr-0 bg-surface"
                  )}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-secondary">
                      {isUser
                        ? `Ваш ответ${msg.inputMode === "voice" ? " (голос)" : ""}`
                        : session.direction === "sales"
                          ? "Клиент / Бриф"
                          : "AI-интервьюер"}
                    </span>
                    {msg.evaluation && !isExamLocked && (
                      <button
                        type="button"
                        onClick={() => setSelectedEvaluation(msg.evaluation)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-subtle px-2 py-0.5 text-xs font-medium text-primary hover:border-accent cursor-pointer"
                      >
                        <span className="font-mono font-semibold">
                          {msg.evaluation.score}/100
                        </span>
                        <span className="text-secondary">Разбор</span>
                      </button>
                    )}
                  </div>

                  {msg.questionPayload?.title && (
                    <p className="mb-1.5 text-sm font-semibold text-primary">
                      {msg.questionPayload.title}
                    </p>
                  )}

                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-primary">
                    {msg.content}
                  </p>

                  {msg.questionPayload?.flawedCodeOrSolution && (
                    <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-canvas p-3.5">
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-warning">
                        <Bug className="h-4 w-4" />
                        Решение с ошибками для аудита
                      </p>
                      <pre className="font-mono text-xs leading-relaxed text-primary whitespace-pre-wrap">
                        {msg.questionPayload.flawedCodeOrSolution}
                      </pre>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          {/* Hint Banner */}
          {hintText && (
            <Card className="border-warning/40 bg-warning-soft/30 p-4">
              <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-warning">
                <Lightbulb className="h-4 w-4" weight="fill" />
                Подсказка AI
              </p>
              <p className="text-sm leading-relaxed text-primary">{hintText}</p>
            </Card>
          )}

          {/* Active Input Area */}
          {session.status === "active" && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Ваш ответ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isMcq && lastAssistantMsg?.questionPayload?.options ? (
                  <div className="grid grid-cols-1 gap-2.5">
                    {lastAssistantMsg.questionPayload.options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={sending}
                        onClick={() => void submitAnswer(opt, "choice", idx)}
                        className="flex items-start gap-3 rounded-xl border border-border bg-canvas p-3.5 text-left text-sm text-primary transition-colors hover:border-accent hover:bg-accent-soft/40 cursor-pointer disabled:opacity-50"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-subtle font-mono text-xs font-bold text-primary">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="leading-relaxed">{opt}</span>
                      </button>
                    ))}
                  </div>
                ) : isBugFix ? (
                  <div className="space-y-3">
                    <Textarea
                      label="1. Какие ошибки вы обнаружили?"
                      rows={3}
                      placeholder="Перечислите баги, уязвимости, проблемы производительности или логики..."
                      value={bugDetails}
                      onChange={(e) => setBugDetails(e.target.value)}
                    />
                    <Textarea
                      label="2. Исправленное решение"
                      rows={5}
                      className="font-mono text-xs"
                      placeholder="Приведите исправленный код или план процесса..."
                      value={bugFixCode}
                      onChange={(e) => setBugFixCode(e.target.value)}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <VoiceInput
                          disabled={sending}
                          onTranscript={(text, mode) => {
                            setInputMode(mode);
                            setBugDetails((prev) =>
                              prev ? `${prev}\n${text}` : text
                            );
                          }}
                        />
                        {!session.isExamMode && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void handleHint()}
                            isLoading={hintLoading}
                          >
                            <Lightbulb className="h-4 w-4" />
                            Подсказка
                          </Button>
                        )}
                      </div>
                      <Button
                        isLoading={sending}
                        disabled={!bugDetails.trim() && !bugFixCode.trim()}
                        onClick={() =>
                          void submitAnswer(
                            `Найденные ошибки:\n${bugDetails}\n\nИсправленное решение:\n${bugFixCode}`,
                            inputMode
                          )
                        }
                      >
                        Отправить на проверку
                        <PaperPlaneRight className="h-4 w-4" weight="bold" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Textarea
                      rows={4}
                      placeholder="Введите ответ или воспользуйтесь голосовым вводом..."
                      value={answer}
                      onChange={(e) => {
                        setAnswer(e.target.value);
                        if (!e.target.value) setInputMode("text");
                      }}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <VoiceInput
                          disabled={sending}
                          onTranscript={(text, mode) => {
                            setInputMode(mode);
                            setAnswer((prev) => (prev ? `${prev} ${text}` : text));
                          }}
                        />
                        {!session.isExamMode && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void handleHint()}
                            isLoading={hintLoading}
                          >
                            <Lightbulb className="h-4 w-4" />
                            Подсказка
                          </Button>
                        )}
                      </div>
                      <Button
                        isLoading={sending}
                        disabled={!answer.trim()}
                        onClick={() => void submitAnswer(answer, inputMode)}
                      >
                        Отправить ответ
                        <PaperPlaneRight className="h-4 w-4" weight="bold" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right: Evaluation & Criteria */}
        <div className="xl:col-span-4">
          <div className="sticky top-20 space-y-4">
            <EvaluationPanel
              evaluation={selectedEvaluation}
              isExamLocked={isExamLocked}
            />
            {session.status === "completed" && session.summary && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <CheckCircle className="h-4 w-4 text-success" weight="fill" />
                    Итоговые рекомендации сессии
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs text-secondary">
                  {session.summary.recommendations.map((rec, i) => (
                    <p key={i}>• {rec}</p>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
