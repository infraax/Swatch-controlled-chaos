"use client";

import { useEffect, useRef, useState } from "react";
import type { QueueSnapshot, TicketStatus, Source } from "@/lib/types";

const SOURCE_BADGE: Record<Source, string> = {
  poster: "Treasure-hunt scan",
  screen: "In-store screen",
  paper: "Paper ticket",
};

export default function LivePosition({
  ticketId,
  storeId,
  source,
  initialPosition,
  initialTotal,
  initialStatus,
  duplicate,
}: {
  ticketId: string;
  storeId: string;
  source: Source;
  initialPosition: number;
  initialTotal: number;
  initialStatus: TicketStatus;
  duplicate: boolean;
}) {
  const [position, setPosition] = useState(initialPosition);
  const [total, setTotal] = useState(initialTotal);
  const [status, setStatus] = useState<TicketStatus>(initialStatus);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource(`/api/stream/${storeId}`);
    esRef.current = es;
    es.addEventListener("snapshot", (ev) => {
      const snap = JSON.parse((ev as MessageEvent).data) as QueueSnapshot;
      const me = snap.positions.find((p) => p.ticketId === ticketId);
      if (me) {
        setPosition(me.position);
        setStatus(me.status);
        setTotal(snap.total);
      } else {
        setStatus("picked_up");
      }
    });
    es.onerror = () => {};
    return () => es.close();
  }, [storeId, ticketId]);

  const isCalled = status === "called";
  const isDone = status === "picked_up" || status === "released";
  const aheadOfMe = Math.max(0, position - 1);

  return (
    <main
      className={`min-h-dvh flex flex-col items-center justify-center p-6 transition-colors ${
        isCalled
          ? "bg-emerald-500 text-white"
          : isDone
            ? "bg-neutral-900 text-neutral-400"
            : "bg-neutral-950 text-neutral-100"
      }`}
    >
      <div className="max-w-md w-full text-center space-y-6">
        <div className="text-xs uppercase tracking-[0.2em] opacity-70">
          {SOURCE_BADGE[source]} · Store {storeId}
        </div>

        {duplicate && (
          <div className="rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
            You already had a spot for this drop. Showing your existing ticket.
          </div>
        )}

        {isDone ? (
          <>
            <h1 className="text-4xl font-semibold">All done</h1>
            <p className="text-sm opacity-80">
              Your spot has been resolved. Enjoy the watch.
            </p>
          </>
        ) : isCalled ? (
          <>
            <div className="text-sm uppercase tracking-widest">It&apos;s your turn</div>
            <h1 className="text-7xl font-bold tabular-nums">#{position}</h1>
            <p className="text-base opacity-90">
              Head to the counter now. You have 5 minutes before your spot is
              released.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-8xl font-bold tabular-nums">#{position}</h1>
            <p className="text-base text-neutral-400">
              {aheadOfMe === 0
                ? "You're next."
                : `${aheadOfMe} ${aheadOfMe === 1 ? "person" : "people"} ahead of you.`}
            </p>
            <div className="text-xs text-neutral-500">
              {total} in queue total
            </div>
          </>
        )}

        <div className="pt-8 text-[10px] tracking-widest text-neutral-600 break-all">
          TICKET {ticketId}
        </div>
      </div>
    </main>
  );
}
