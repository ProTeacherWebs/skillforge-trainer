"use client";

import * as React from "react";
import Link from "next/link";
import {
  Plus,
  Trash,
  ArrowRight,
  SlidersHorizontal,
} from "@phosphor-icons/react";
import { SALES_METHODOLOGIES, CLIENT_PERSONAS, BUSINESS_SPHERES } from "@/data/methodologies";
import { INTERVIEW_DOMAINS } from "@/data/interview-domains";
import type {
  ClientPersona,
  CustomScenarioDTO,
  DifficultyLevel,
  SalesMethodologyCode,
  TrainingDirection,
} from "@/types/training";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { formatDifficultyLabel } from "@/lib/utils";

export default function ScenariosPage() {
  const { notify } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [scenarios, setScenarios] = React.useState<CustomScenarioDTO[]>([]);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [direction, setDirection] = React.useState<TrainingDirection>("sales");
  const [title, setTitle] = React.useState("");
  const [methodology, setMethodology] = React.useState<SalesMethodologyCode>("PAS");
  const [businessSphere, setBusinessSphere] = React.useState(BUSINESS_SPHERES[0]);
  const [productDescription, setProductDescription] = React.useState("");
  const [targetAudience, setTargetAudience] = React.useState("");
  const [clientPersona, setClientPersona] = React.useState<ClientPersona>("skeptical");
  const [specialization, setSpecialization] = React.useState(
    INTERVIEW_DOMAINS[0].specializations[0]
  );
  const [vacancyText, setVacancyText] = React.useState("");
  const [difficulty, setDifficulty] = React.useState<DifficultyLevel>("middle");

  React.useEffect(() => {
    let active = true;
    fetch("/api/scenarios")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.scenarios)) {
          setScenarios(data.scenarios);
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

  const resetForm = () => {
    setTitle("");
    setProductDescription("");
    setTargetAudience("");
    setVacancyText("");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      notify("Укажите название сценария.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          direction,
          title: title.trim(),
          methodology: direction === "sales" ? methodology : null,
          businessSphere: direction === "sales" ? businessSphere : null,
          productDescription:
            direction === "sales" ? productDescription.trim() : null,
          targetAudience: direction === "sales" ? targetAudience.trim() : null,
          clientPersona: direction === "sales" ? clientPersona : null,
          specialization: direction === "interview" ? specialization : null,
          vacancyText: direction === "interview" ? vacancyText.trim() : null,
          difficulty,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        notify(
          data?.message ?? "Не удалось сохранить сценарий (проверьте БД).",
          "error"
        );
        return;
      }
      setScenarios((prev) => [data.scenario, ...prev]);
      setModalOpen(false);
      resetForm();
      notify("Сценарий сохранён.", "success");
    } catch {
      notify("Ошибка сети при создании сценария.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (!res.ok) {
        notify("Не удалось удалить сценарий.", "error");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
      notify("Сценарий удалён.", "info");
    } catch {
      notify("Ошибка сети при удалении.", "error");
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-primary">
            Мои сценарии тренировок
          </h1>
          <p className="text-sm text-secondary">
            Опишите свой продукт, целевую аудиторию или конкретную вакансию для многократных тренировок
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" weight="bold" />
          Создать сценарий
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : scenarios.length === 0 ? (
        <Card className="p-8 text-center">
          <SlidersHorizontal className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-2 text-sm font-semibold text-primary">
            Собственных сценариев пока нет
          </p>
          <p className="mt-1 text-xs text-secondary">
            Создайте шаблон под ваш продукт, услугу, целевую аудиторию или целевую вакансию.
          </p>
          <Button className="mt-4" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Создать первый сценарий
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {scenarios.map((sc) => (
            <Card key={sc.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="accent">
                      {sc.direction === "sales" ? "Продажи" : "Собеседование"}
                    </Badge>
                    {sc.methodology && (
                      <Badge variant="outline" className="font-mono">
                        {sc.methodology}
                      </Badge>
                    )}
                    <Badge variant="default">
                      {formatDifficultyLabel(sc.difficulty)}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    aria-label="Удалить сценарий"
                    onClick={() => void handleDelete(sc.id)}
                    className="rounded-lg p-1.5 text-muted hover:bg-subtle hover:text-danger cursor-pointer"
                  >
                    <Trash className="h-4 w-4" />
                  </button>
                </div>
                <CardTitle className="pt-1">{sc.title}</CardTitle>
                <CardDescription className="line-clamp-2">
                  {sc.direction === "sales"
                    ? sc.productDescription || sc.businessSphere || "Продажи и маркетинг"
                    : sc.vacancyText || sc.specialization || "Интервью"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {sc.targetAudience && (
                  <p className="text-xs text-secondary">
                    <span className="font-semibold text-primary">ЦА: </span>
                    {sc.targetAudience}
                  </p>
                )}
                <div className="flex justify-end border-t border-border pt-3">
                  <Link
                    href={
                      sc.direction === "sales"
                        ? `/sales?scenarioId=${sc.id}${sc.methodology ? `&methodology=${sc.methodology}` : ""}`
                        : `/interview?tab=scenario&scenarioId=${sc.id}`
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                  >
                    Запустить тренировку
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Новый сценарий тренировки"
        description="Сценарий сохранится в вашем профиле и будет доступен при запуске тренировок"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Направление"
              value={direction}
              onChange={(e) =>
                setDirection(e.target.value as TrainingDirection)
              }
              options={[
                { value: "sales", label: "Продажи и маркетинг" },
                { value: "interview", label: "Собеседование" },
              ]}
            />
            <Select
              label="Сложность"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as DifficultyLevel)
              }
              options={[
                { value: "junior", label: "Junior" },
                { value: "middle", label: "Middle" },
                { value: "senior", label: "Senior" },
                { value: "lead", label: "Lead" },
              ]}
            />
          </div>

          <Input
            label="Название сценария"
            placeholder="Например: Продажа облачной CRM владельцам клиник"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          {direction === "sales" ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Select
                  label="Методика"
                  value={methodology}
                  onChange={(e) =>
                    setMethodology(e.target.value as SalesMethodologyCode)
                  }
                  options={SALES_METHODOLOGIES.map((m) => ({
                    value: m.code,
                    label: `${m.code} — ${m.expansion}`,
                  }))}
                />
                <Select
                  label="Характер клиента"
                  value={clientPersona}
                  onChange={(e) =>
                    setClientPersona(e.target.value as ClientPersona)
                  }
                  options={CLIENT_PERSONAS.map((p) => ({
                    value: p.id,
                    label: p.title,
                  }))}
                />
              </div>
              <Select
                label="Сфера бизнеса"
                value={businessSphere}
                onChange={(e) => setBusinessSphere(e.target.value)}
                options={BUSINESS_SPHERES.map((b) => ({ value: b, label: b }))}
              />
              <Textarea
                label="Описание продукта или услуги"
                rows={3}
                placeholder="Что вы продаёте, стоимость, ключевое УТП, сроки внедрения..."
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
              />
              <Textarea
                label="Портрет целевой аудитории"
                rows={2}
                placeholder="Кто ЛПР, какие главные боли, бюджет и возражения..."
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
              />
            </>
          ) : (
            <>
              <Input
                label="Специализация"
                placeholder="Например: Backend Node.js / PostgreSQL"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
              />
              <Textarea
                label="Описание вакансии или контекст интервью"
                rows={5}
                placeholder="Вставьте требования вакансии или фокусные темы проверки..."
                value={vacancyText}
                onChange={(e) => setVacancyText(e.target.value)}
              />
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              onClick={() => setModalOpen(false)}
              type="button"
            >
              Отмена
            </Button>
            <Button type="submit" isLoading={saving}>
              Сохранить сценарий
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
