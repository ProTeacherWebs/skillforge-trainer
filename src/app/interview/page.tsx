import { Suspense } from "react";
import { InterviewSetup } from "@/components/trainers/interview-setup";
import { Skeleton } from "@/components/ui/skeleton";

async function InterviewSetupLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const tab = typeof sp.tab === "string" ? sp.tab : undefined;
  const format = typeof sp.format === "string" ? sp.format : undefined;
  const domain = typeof sp.domain === "string" ? sp.domain : undefined;
  const scenarioId =
    typeof sp.scenarioId === "string" ? sp.scenarioId : undefined;

  return (
    <InterviewSetup
      initialTab={tab}
      initialFormat={format}
      initialDomain={domain}
      initialScenarioId={scenarioId}
    />
  );
}

export default function InterviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Подготовка к собеседованиям
        </h1>
        <p className="text-sm text-secondary">
          Пять форматов практики, адаптивная сложность и индивидуальный разбор под описание вакансии
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <InterviewSetupLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
