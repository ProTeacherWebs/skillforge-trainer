import { Suspense } from "react";
import { SessionRoom } from "@/components/session/session-room";
import { Skeleton } from "@/components/ui/skeleton";

async function SessionRoomLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SessionRoom sessionId={id} />;
}

export default function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <SessionRoomLoader params={params} />
    </Suspense>
  );
}
