import { Suspense } from "react";
import { SalesSetup } from "@/components/trainers/sales-setup";
import { Skeleton } from "@/components/ui/skeleton";

async function SalesSetupLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const methodology =
    typeof sp.methodology === "string" ? sp.methodology : undefined;
  const scenarioId =
    typeof sp.scenarioId === "string" ? sp.scenarioId : undefined;

  return (
    <SalesSetup
      initialMethodology={methodology}
      initialScenarioId={scenarioId}
    />
  );
}

export default function SalesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="space-y-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-primary">
          Тренажёр продаж и маркетинга
        </h1>
        <p className="text-sm text-secondary">
          Выберите одну из 12 методик, характер клиента, сферу бизнеса и формат практики
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <SalesSetupLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
