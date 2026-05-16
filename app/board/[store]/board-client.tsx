"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import type { QueueSnapshot, Source } from "@/lib/types";

const SOURCE_DOT: Record<Source, string> = {
  poster: "bg-amber-400",
  screen: "bg-sky-400",
  paper: "bg-neutral-500",
};

export default function BoardClient({ storeId }: { storeId: string }) {
  const [snap, setSnap] = useState<QueueSnapshot | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [scanPath, setScanPath] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const lastNonceRef = useRef<string | null>(null);

  useEffect(() => {
    const es = new EventSource(`/api/stream/${storeId}`);
    es.addEventListener("snapshot", (ev) => {
      setSnap(JSON.parse((ev as MessageEvent).data));
    });
    return () => es.close();
  }, [storeId]);

  useEffect(() => {
    let alive = true;
    const fetchCurrent = async () => {
      const r = await fetch(`/api/screen/${storeId}/current`, {
        cache: "no-store",
      });
      if (!alive) return;
      const j = (await r.json()) as {
        nonce: string;
        expiresAt: number;
        scanPath: string;
      };
      if (j.nonce !== lastNonceRef.current) {
        lastNonceRef.current = j.nonce;
        const url = `${window.location.origin}${j.scanPath}`;
        const dataUrl = await QRCode.toDataURL(url, {
          errorCorrectionLevel: "Q",
          margin: 2,
          width: 720,
          color: { dark: "#000000", light: "#ffffff" },
        });
        setQrDataUrl(dataUrl);
        setScanPath(j.scanPath);
        setExpiresAt(j.expiresAt);
      }
    };
    fetchCurrent();
    const id = setInterval(fetchCurrent, 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [storeId]);

  useEffect(() => {
    const id = setInterval(() => {
      setCountdown(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    }, 200);
    return () => clearInterval(id);
  }, [expiresAt]);

  const total = snap?.total ?? 0;
  const calledPos = snap?.nowServingPosition;
  const visiblePositions = snap?.positions.slice(0, 12) ?? [];

  return (
    <main className="min-h-dvh grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] bg-black text-white">
      <section className="flex flex-col items-center justify-center p-10 border-b lg:border-b-0 lg:border-r border-neutral-900">
        <div className="text-xs uppercase tracking-[0.3em] text-neutral-500 mb-2">
          Store {storeId} · Scan to join the queue
        </div>
        <div className="relative aspect-square w-full max-w-[480px] rounded-2xl bg-white p-6 shadow-2xl">
          {qrDataUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="Scan to join queue"
              className="w-full h-full"
            />
          )}
        </div>
        <div className="mt-4 flex items-center gap-3 text-sm text-neutral-400">
          <div className="size-2 rounded-full bg-sky-400 animate-pulse" />
          New code in {countdown}s
        </div>
        {scanPath && (
          <a
            href={scanPath}
            className="mt-2 text-[10px] uppercase tracking-widest text-neutral-700 hover:text-neutral-400"
          >
            (dev) click QR to simulate scan
          </a>
        )}
      </section>

      <section className="flex flex-col p-10">
        <div className="text-xs uppercase tracking-[0.3em] text-neutral-500">
          Now serving
        </div>
        <div className="mt-2 text-9xl font-bold tabular-nums">
          {calledPos ? `#${calledPos}` : "—"}
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 text-center">
          <Stat label="In queue" value={total} />
          <Stat label="Waiting" value={snap?.waiting ?? 0} />
        </div>

        <div className="mt-10 flex-1 overflow-hidden">
          <div className="text-xs uppercase tracking-[0.3em] text-neutral-500 mb-3">
            Next up
          </div>
          <ul className="space-y-1">
            {visiblePositions.length === 0 && (
              <li className="text-neutral-600 text-sm">Queue is empty.</li>
            )}
            {visiblePositions.map((p) => (
              <li
                key={p.ticketId}
                className={`flex items-center justify-between rounded-md px-3 py-2 text-lg tabular-nums ${
                  p.status === "called"
                    ? "bg-emerald-500 text-white"
                    : "bg-neutral-950"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`size-2 rounded-full ${SOURCE_DOT[p.source]}`}
                  />
                  <span className="text-neutral-500 w-10">#{p.position}</span>
                  <span className="font-mono text-sm text-neutral-300">
                    {p.identityDisplay}
                  </span>
                </div>
                {p.status === "called" && (
                  <span className="text-xs uppercase tracking-widest">
                    Called
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-neutral-900 p-4">
      <div className="text-xs uppercase tracking-[0.2em] text-neutral-500">
        {label}
      </div>
      <div className="mt-1 text-4xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}
