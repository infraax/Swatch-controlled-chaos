import { notFound } from "next/navigation";
import { getTicket, ticketPosition } from "@/lib/store";
import LivePosition from "./live-position";

export const dynamic = "force-dynamic";

export default async function MePage({
  params,
  searchParams,
}: {
  params: Promise<{ ticket: string }>;
  searchParams: Promise<{ dup?: string }>;
}) {
  const { ticket: ticketId } = await params;
  const { dup } = await searchParams;
  const t = getTicket(ticketId);
  if (!t) notFound();
  const pos = ticketPosition(ticketId);
  return (
    <LivePosition
      ticketId={ticketId}
      storeId={t.storeId}
      source={t.source}
      initialPosition={pos?.position ?? 0}
      initialTotal={pos?.total ?? 0}
      initialStatus={pos?.status ?? "waiting"}
      duplicate={dup === "1"}
    />
  );
}
