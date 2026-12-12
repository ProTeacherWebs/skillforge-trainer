"use client";

import * as React from "react";
import Link from "next/link";
import {
  WarningOctagon,
  CheckCircle,
  ArrowRight,
  Target,
} from "@phosphor-icons/react";
import type { MistakeItemDTO } from "@/types/training";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";

export default function MistakesPage() {
  const { notify } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [items, setItems] = React.useState<MistakeItemDTO[]>([]);
  const [filter, setFilter] = React.useState<string>("open");

  React.useEffect(() => {
    let active = true;
    fetch("/api/mistakes")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.mistakes)) {
          setItems(data.mistakes);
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

  const toggleStatus = async (item: MistakeItemDTO) => {
    const nextStatus = item.status === "open" ? "resolved" : "open";
    try {
      const res = await fetch(`/api/mistakes/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        notify("Не удалось обновить статус темы.", "error");
        return;
      }
      setItems((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, status: nextStatus } : m))
      );
      notify(
        nextStatus === "resolved"
          ? "Тема отмечена как проработанная."
          : "Тема возвращена на повторение.",
        "success"
      );
    } catch {
      notify("Ошибка сети при обновлении.", "error");
    }
  };

  const visible = items.filter((i) =>
    filter === "all" ? true : i.status === filter
  );

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            Работа над ошибками
          </h1>
          <p className="text-sm text-secondary">
            Сюда автоматически попадают темы, где оценка была ниже 75 баллов
          </p>
        </div>
        <Tabs
          value={filter}
          onChange={setFilter}
          items={[
            {
              value: "open",
              label: "На повторении",
              badge: items.filter((i) => i.status === "open").length,
            },
            {
              value: "resolved",
              label: "Проработано",
              badge: items.filter((i) => i.status === "resolved").length,
            },
            { value: "all", label: "Все", badge: items.length },
          ]}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Card className="p-8 text-center">
          <WarningOctagon className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-2 text-sm font-semibold text-primary">
            {filter === "open"
              ? "Открытых слабых тем пока нет"
              : "Список пуст"}
          </p>
          <p className="mt-1 text-xs text-secondary">
            После тренировок с оценкой ниже 75 баллов система сама добавит сюда проблемные темы и рекомендации.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent">
                      {item.direction === "sales" ? "Продажи" : "Собеседование"}
                    </Badge>
                    <Badge variant="danger" className="font-mono">
                      {item.score}/100
                    </Badge>
                    {item.status === "resolved" && (
                      <Badge variant="success">Проработано</Badge>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-primary">
                    {item.topicLabel}
                  </h3>
                  <p className="text-xs leading-relaxed text-secondary">
                    {item.mistakeSummary}
                  </p>
                  <p className="text-xs text-primary">
                    <span className="font-semibold">Рекомендация: </span>
                    {item.recommendation}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    href={
                      item.direction === "sales"
                        ? `/sales?methodology=${encodeURIComponent(item.topicKey)}`
                        : `/interview`
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-accent px-3.5 text-xs font-medium text-accent-fg hover:bg-accent-hover"
                  >
                    <Target className="h-3.5 w-3.5" />
                    Отработать тему
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void toggleStatus(item)}
                  >
                    <CheckCircle className="h-4 w-4" />
                    {item.status === "open" ? "Проработано" : "Вернуть"}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
