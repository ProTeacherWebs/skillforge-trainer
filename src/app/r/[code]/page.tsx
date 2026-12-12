import { Suspense } from "react";
import { ResumeLanding } from "@/components/resume-bridge/resume-landing";
import { Skeleton } from "@/components/ui/skeleton";

async function ResumeLandingLoader({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <ResumeLanding code={code} />;
}

export default function ResumeInvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-80 w-full" />}>
      <ResumeLandingLoader params={params} />
    </Suspense>
  );
}
