"use client";

import { useEffect, useState } from "react";
import type { QueueSnapshot, Source } from "@/lib/types";

const SOURCE_DOT: Record<Source, string> = {
  poster: "bg-amber-400",
  screen: "bg-sky-400",
  paper: "bg-neutral-500",
};

export default function StaffClient({ storeId }: { storeId: string }) {
  const [snap, setSnap] = useState<QueueSnapshot | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    const es = new EventSource(`/api/stream/${storeId}`);
    es.addEventListener("snapshot", (ev) => {
      setSnap(JSON.parse((ev as MessageEvent).data));
    });
    return () => es.close();
  }, [storeId]);

  async function callNext() {
    setBusy("call");
    await fetch(`/api/staff/${storeId}/call-next`, { method: "POST" });
    setBusy(null);
  }

  async function paperTicket() {
    setBusy("paper");
    await fetch(`/api/staff/${storeId}/paper-ticket`, { method: "POST" });
    setBusy(null);
  }

  async function release(ticketId: string) {
    setBusy(`release-${ticketId}`);
    await fetch(`/api/staff/${storeId}/release`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketId }),
    });
    setBusy(null);
  }

  return (
    <main className="min-h-dvh bg-neutral-950 text-neutral-100 p-6">
      <header className="max-w-4xl mx-auto flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-neutral-500">
            Staff console
          </div>
          <h1 className="text-2xl font-semibold mt-1">Store {storeId}</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={callNext}
            disabled={busy === "call" || (snap?.waiting ?? 0) === 0}
            className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed text-black font-medium"
          >
            Call next →
          </button>
          <button
            onClick={paperTicket}
            disabled={busy === "paper"}
            className="px-4 py-2 rounded-md bg-neutral-800 hover:bg-neutral-700 text-neutral-100"
          >
            Issue paper ticket
          </button>
        </div>
      </header>

      <section className="max-w-4xl mx-auto mt-6 grid grid-cols-3 gap-3">
        <Stat label="In queue" value={snap?.total ?? 0} />
        <Stat label="Waiting" value={snap?.waiting ?? 0} />
        <Stat
          label="Now serving"
          value={snap?.nowServingPosition ?? null}
        />
      </section>

      <section className="max-w-4xl mx-auto mt-8">
        <div className="text-xs uppercase tracking-[0.3em] text-neutral-500 mb-3">
          Queue
        </div>
        <ul className="space-y-1">
          {snap?.positions.length === 0 && (
            <li className="text-neutral-600 text-sm">Empty.</li>
          )}
          {snap?.positions.map((p) => (
            <li
              key={p.ticketId}
              className={`flex items-center justify-between rounded-md px-3 py-2 ${
                p.status === "called"
                  ? "bg-emerald-500/20 border border-emerald-500/40"
                  : "bg-neutral-900"
              }`}
            >
              <div className="flex items-center gap-3 text-sm">
                <span className={`size-2 rounded-full ${SOURCE_DOT[p.source]}`} />
                <span className="w-10 text-neutral-500 tabular-nums">
                  #{p.position}
                </span>
                <span className="font-mono">{p.identityDisplay}</span>
                <span className="text-xs uppercase tracking-widest text-neutral-600">
                  {p.source}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {p.status === "called" && (
                  <span className="text-xs uppercase tracking-widest text-emerald-400">
                    At counter
                  </span>
                )}
                <button
                  onClick={() => release(p.ticketId)}
                  disabled={busy === `release-${p.ticketId}`}
                  className="text-xs text-neutral-500 hover:text-red-400"
                >
                  Release
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <footer className="max-w-4xl mx-auto mt-8 text-xs text-neutral-600">
        <div className="flex items-center gap-4">
          <span>
            <span className="inline-block size-2 rounded-full bg-amber-400 mr-2 align-middle" />
            Poster — priority 1
          </span>
          <span>
            <span className="inline-block size-2 rounded-full bg-sky-400 mr-2 align-middle" />
            Screen — priority 2
          </span>
          <span>
            <span className="inline-block size-2 rounded-full bg-neutral-500 mr-2 align-middle" />
            Paper — priority 3
          </span>
        </div>
      </footer>
    </main>
  );
}

function Stat({
  label,
  value,
}: {
  label: string;
  value: number | null;
}) {
  return (
    <div className="rounded-xl border border-neutral-900 p-4">
      <div className="text-xs uppercase tracking-[0.2em] text-neutral-500">
        {label}
      </div>
      <div className="mt-1 text-3xl font-semibold tabular-nums">
        {value === null || value === 0 ? "—" : value}
      </div>
    </div>
  );
}
