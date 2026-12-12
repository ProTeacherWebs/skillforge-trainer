"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpenText,
  ArrowRight,
  CheckCircle,
  XCircle,
} from "@phosphor-icons/react";
import { SALES_METHODOLOGIES } from "@/data/methodologies";
import { INTERVIEW_PLAYBOOKS } from "@/data/knowledge-base";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";

export default function KnowledgeBasePage() {
  const [tab, setTab] = React.useState("all");
  const [query, setQuery] = React.useState("");

  const q = query.trim().toLowerCase();

  const filteredSales = SALES_METHODOLOGIES.filter((m) => {
    if (tab === "interview") return false;
    if (!q) return true;
    return (
      m.code.toLowerCase().includes(q) ||
      m.name.toLowerCase().includes(q) ||
      m.shortDesc.toLowerCase().includes(q) ||
      m.expansion.toLowerCase().includes(q)
    );
  });

  const filteredInterview = INTERVIEW_PLAYBOOKS.filter((a) => {
    if (tab === "sales") return false;
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.summary.toLowerCase().includes(q) ||
      a.tag.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          База знаний
        </h1>
        <p className="text-sm text-secondary">
          Теория всех 12 методик продаж, техники собеседований и практические примеры «слабо → сильно»
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: "all", label: "Все материалы", badge: 17 },
            { value: "sales", label: "12 методик продаж", badge: 12 },
            { value: "interview", label: "Собеседования", badge: 5 },
          ]}
        />
        <div className="w-full sm:w-72">
          <Input
            placeholder="Поиск по методике или теме..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {filteredSales.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-primary">
            Методики продаж и маркетинга
          </h2>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredSales.map((m) => (
              <Card key={m.code} id={m.code} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="accent" className="font-mono">
                      {m.code}
                    </Badge>
                    <span className="font-mono text-[11px] text-muted">
                      {m.expansion}
                    </span>
                  </div>
                  <CardTitle className="pt-1 text-base">{m.name}</CardTitle>
                  <CardDescription>{m.shortDesc}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Структура
                    </p>
                    <div className="space-y-1.5">
                      {m.steps.map((s) => (
                        <div
                          key={s.key}
                          className="rounded-xl border border-border bg-canvas px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-primary">{s.name}: </span>
                          <span className="text-secondary">{s.description}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-danger/25 bg-danger-soft/30 p-3 text-xs">
                      <p className="mb-1 flex items-center gap-1 font-semibold text-danger">
                        <XCircle className="h-3.5 w-3.5" weight="fill" />
                        Слабый вариант
                      </p>
                      <p className="text-secondary">{m.weakExample}</p>
                    </div>
                    <div className="rounded-xl border border-success/25 bg-success-soft/30 p-3 text-xs">
                      <p className="mb-1 flex items-center gap-1 font-semibold text-success">
                        <CheckCircle className="h-3.5 w-3.5" weight="fill" />
                        Сильный пример
                      </p>
                      <p className="text-primary">{m.strongExample}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <span className="text-[11px] text-secondary">{m.bestFor}</span>
                    <Link
                      href={`/sales?methodology=${m.code}`}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-accent hover:underline"
                    >
                      Тренировать
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {filteredInterview.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-primary">
            Методики и техники собеседований
          </h2>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredInterview.map((art) => (
              <Card key={art.id}>
                <CardHeader>
                  <Badge variant="outline" className="w-fit">
                    {art.tag}
                  </Badge>
                  <CardTitle className="pt-1 text-base">{art.title}</CardTitle>
                  <CardDescription>{art.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {art.formula && (
                    <ul className="space-y-1.5 text-xs text-primary">
                      {art.formula.map((line, idx) => (
                        <li
                          key={idx}
                          className="rounded-lg border border-border bg-canvas px-3 py-2"
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-danger/25 bg-danger-soft/30 p-3 text-xs">
                      <p className="mb-1 font-semibold text-danger">Слабо</p>
                      <p className="text-secondary">{art.exampleBefore}</p>
                    </div>
                    <div className="rounded-xl border border-success/25 bg-success-soft/30 p-3 text-xs">
                      <p className="mb-1 font-semibold text-success">Сильно</p>
                      <p className="text-primary">{art.exampleAfter}</p>
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-border pt-3">
                    <Link
                      href={art.practiceLink}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                    >
                      Перейти к практике
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      {filteredSales.length === 0 && filteredInterview.length === 0 && (
        <Card className="p-8 text-center">
          <BookOpenText className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-2 text-sm font-semibold text-primary">
            Материалы по запросу не найдены
          </p>
        </Card>
      )}
    </div>
  );
}
