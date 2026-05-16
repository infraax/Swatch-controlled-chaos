import Link from "next/link";

const MESSAGES: Record<string, { title: string; body: string }> = {
  invalid_token: {
    title: "Invalid QR code",
    body: "This code can't be verified. It may have been tampered with or printed from an old run.",
  },
  malformed_url: {
    title: "Malformed link",
    body: "Try scanning the QR again, or ask a staff member for a paper ticket.",
  },
  already_used: {
    title: "Code already claimed",
    body: "Someone else got here first. Find another poster — they're scattered around the area.",
  },
  invalid_or_expired: {
    title: "This screen QR expired",
    body: "Watch the big screen — a fresh code is being displayed now. You have to scan it within seconds.",
  },
  race_lost: {
    title: "Beaten by a millisecond",
    body: "Another phone claimed this code at the same moment. Find another QR.",
  },
};

export default function ScanError({ code }: { code: string }) {
  const m = MESSAGES[code] ?? {
    title: "Scan failed",
    body: `Unknown error (${code}). Try again or speak to staff.`,
  };
  return (
    <main className="min-h-dvh flex items-center justify-center p-6 bg-neutral-950 text-neutral-100">
      <div className="max-w-md w-full text-center space-y-4">
        <div className="text-5xl">⚠</div>
        <h1 className="text-2xl font-semibold">{m.title}</h1>
        <p className="text-neutral-400">{m.body}</p>
        <Link
          href="/"
          className="inline-block mt-6 px-5 py-2 rounded-full bg-white text-black text-sm font-medium"
        >
          Back to start
        </Link>
      </div>
    </main>
  );
}
