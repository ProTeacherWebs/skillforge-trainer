import * as React from "react";
import {
  CheckCircle,
  XCircle,
  Sparkle,
  LockKey,
  WarningCircle,
} from "@phosphor-icons/react";
import type { TurnEvaluation } from "@/types/training";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScoreRing } from "@/components/ui/score-ring";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Badge } from "@/components/ui/badge";
import { getScoreTone } from "@/lib/utils";

interface EvaluationPanelProps {
  evaluation: TurnEvaluation | null;
  isExamLocked: boolean;
}

export function EvaluationPanel({
  evaluation,
  isExamLocked,
}: EvaluationPanelProps) {
  if (isExamLocked) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LockKey className="h-4 w-4 text-warning" weight="bold" />
            Режим экзамена
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-secondary">
          Промежуточные оценки, чеклисты и улучшенные ответы скрыты на время экзамена.
          После нажатия «Завершить экзамен» вы получите полный разбор по каждому шагу.
        </CardContent>
      </Card>
    );
  }

  if (!evaluation) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Оценка и разбор AI</CardTitle>
        </CardHeader>
        <CardContent className="text-sm leading-relaxed text-secondary">
          Отправьте первый ответ (текстом, голосом или выбором варианта), чтобы получить
          оценку по 100-балльной шкале, проверку методики, сильные и слабые стороны и
          улучшенный эталонный вариант.
        </CardContent>
      </Card>
    );
  }

  const subscoreItems = [
    {
      label: "Методика / точность",
      val: evaluation.subscores.methodologyOrAccuracy,
    },
    { label: "Аргументация", val: evaluation.subscores.argumentation },
    { label: "Структура", val: evaluation.subscores.structure },
    { label: "Коммуникация", val: evaluation.subscores.communication },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base">Оценка последнего ответа</CardTitle>
              {evaluation.weakTopicLabel && (
                <Badge variant="warning" className="mt-1.5">
                  Тема на повторение: {evaluation.weakTopicLabel}
                </Badge>
              )}
            </div>
            <ScoreRing score={evaluation.score} size={78} strokeWidth={6} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2.5">
            {subscoreItems.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-secondary">{item.label}</span>
                  <span className="font-mono font-semibold text-primary">
                    {item.val}/100
                  </span>
                </div>
                <ProgressBar value={item.val} tone={getScoreTone(item.val)} />
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-border bg-canvas p-3 text-xs leading-relaxed text-primary">
            <p className="mb-1 font-semibold text-secondary">Аргументация оценки:</p>
            {evaluation.argumentation}
          </div>
        </CardContent>
      </Card>

      {evaluation.methodologyChecklist.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Чеклист соблюдения методики</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {evaluation.methodologyChecklist.map((step, idx) => (
              <div
                key={`${step.step}-${idx}`}
                className="flex items-start gap-2.5 rounded-xl border border-border bg-canvas p-2.5 text-xs"
              >
                {step.passed ? (
                  <CheckCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-success"
                    weight="fill"
                  />
                ) : (
                  <XCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                    weight="fill"
                  />
                )}
                <div>
                  <p className="font-semibold text-primary">{step.step}</p>
                  <p className="mt-0.5 text-secondary">{step.comment}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-4 pt-5">
          {evaluation.strengths.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-success">
                Сильные стороны
              </p>
              <ul className="space-y-1 text-xs text-primary">
                {evaluation.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <CheckCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.weaknesses.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-warning">
                Точки роста
              </p>
              <ul className="space-y-1 text-xs text-primary">
                {evaluation.weaknesses.map((w, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <WarningCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.recommendations.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Рекомендации
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs text-secondary">
                {evaluation.recommendations.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {evaluation.improvedAnswer && (
            <div className="rounded-xl border border-accent/25 bg-accent-soft/50 p-3.5">
              <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-accent">
                <Sparkle className="h-3.5 w-3.5" weight="fill" />
                Улучшенный вариант ответа
              </p>
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-primary">
                {evaluation.improvedAnswer}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
