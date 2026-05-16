"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const SOURCE_LABEL: Record<string, string> = {
  poster: "Poster scan",
  screen: "In-store screen",
  paper: "Paper ticket",
};

export default function AuthForm({
  claimId,
  storeId,
  source,
  demoOtp,
}: {
  claimId: string;
  storeId: string;
  source: string;
  demoOtp: string;
}) {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"phone" | "code">("phone");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submitPhone(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^\+?[0-9 ]{6,16}$/.test(phone)) {
      setError("Please enter a valid phone number.");
      return;
    }
    setStage("code");
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const r = await fetch("/api/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ claimId, phone, code }),
    });
    setBusy(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setError(j.error ?? "Unknown error");
      return;
    }
    const j = (await r.json()) as { ticketId: string; duplicate: boolean };
    router.push(`/me/${j.ticketId}${j.duplicate ? "?dup=1" : ""}`);
  }

  return (
    <main className="min-h-dvh flex items-center justify-center p-6 bg-neutral-950 text-neutral-100">
      <div className="max-w-sm w-full space-y-6">
        <header className="text-center space-y-2">
          <div className="text-xs uppercase tracking-wider text-neutral-500">
            {SOURCE_LABEL[source] ?? source} · Store {storeId}
          </div>
          <h1 className="text-2xl font-semibold">Claim your spot</h1>
          <p className="text-sm text-neutral-400">
            One watch per person. We bind your queue position to a phone number
            so no one can sell or steal your spot.
          </p>
        </header>

        {stage === "phone" && (
          <form onSubmit={submitPhone} className="space-y-3">
            <label className="block text-sm text-neutral-300">
              Phone number
              <input
                autoFocus
                inputMode="tel"
                placeholder="+31 6 12345678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-md bg-neutral-900 border border-neutral-800 px-3 py-2 text-base outline-none focus:border-neutral-500"
              />
            </label>
            <button
              type="submit"
              className="w-full rounded-full bg-white text-black py-3 font-medium"
            >
              Send code
            </button>
          </form>
        )}

        {stage === "code" && (
          <form onSubmit={submitCode} className="space-y-3">
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <strong>Demo mode:</strong> SMS isn&apos;t wired up. Your code is{" "}
              <span className="font-mono text-amber-100">{demoOtp}</span>
            </div>
            <label className="block text-sm text-neutral-300">
              6-digit code sent to {phone}
              <input
                autoFocus
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className="mt-1 w-full rounded-md bg-neutral-900 border border-neutral-800 px-3 py-2 text-2xl tracking-[0.5em] text-center font-mono outline-none focus:border-neutral-500"
              />
            </label>
            {error && (
              <p className="text-sm text-red-400">{prettyError(error)}</p>
            )}
            <button
              type="submit"
              disabled={busy || code.length !== 6}
              className="w-full rounded-full bg-white text-black py-3 font-medium disabled:opacity-50"
            >
              {busy ? "Verifying…" : "Verify"}
            </button>
            <button
              type="button"
              onClick={() => {
                setCode("");
                setStage("phone");
              }}
              className="w-full text-xs text-neutral-500 hover:text-neutral-300"
            >
              Change phone number
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

function prettyError(code: string) {
  switch (code) {
    case "bad_code":
      return "Code doesn't match. Try again.";
    case "expired":
      return "This claim expired. Scan a new QR.";
    case "already_used":
      return "This claim was already used.";
    case "claim_not_found":
      return "Claim not found — scan again.";
    default:
      return code;
  }
}
