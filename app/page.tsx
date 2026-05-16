import Link from "next/link";
import QRCode from "qrcode";
import { buildPosterUrl } from "@/lib/hmac";
import { headers } from "next/headers";

const STORE = "AMS";
const POSTER_COUNT = 8;

export const dynamic = "force-dynamic";

async function originFromHeaders() {
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "http";
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${proto}://${host}`;
}

export default async function Home() {
  const origin = await originFromHeaders();
  const posters = await Promise.all(
    Array.from({ length: POSTER_COUNT }, async (_, i) => {
      const url = buildPosterUrl(origin, STORE, i);
      const qr = await QRCode.toDataURL(url, {
        errorCorrectionLevel: "Q",
        margin: 1,
        width: 200,
      });
      return { idx: i, url, qr };
    }),
  );

  return (
    <main className="min-h-dvh bg-neutral-950 text-neutral-100">
      <section className="max-w-5xl mx-auto px-6 py-16">
        <div className="text-xs uppercase tracking-[0.3em] text-neutral-500">
          Proof of concept
        </div>
        <h1 className="mt-2 text-4xl md:text-5xl font-semibold tracking-tight">
          Controlled chaos
        </h1>
        <p className="mt-4 max-w-2xl text-neutral-400 leading-relaxed">
          A physical-presence digital queue for hype drops. Posters are
          scattered around the area, one-time QRs on a rotating screen sit
          inside the store. Scan, verify with a phone code, get a position.
          Show up when you&apos;re called. One watch per person, enforced by
          phone-number binding instead of street-fight.
        </p>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-3">
          <DemoCard
            title="Big screen"
            sub="Auto-rotating QR + live queue"
            href={`/board/${STORE}`}
            tone="bg-sky-500/10 border-sky-500/30"
          />
          <DemoCard
            title="Staff console"
            sub="Call next · paper ticket · release"
            href={`/staff/${STORE}`}
            tone="bg-emerald-500/10 border-emerald-500/30"
          />
          <DemoCard
            title="Scan a poster"
            sub="Below — pre-generated for demo"
            href="#posters"
            tone="bg-amber-500/10 border-amber-500/30"
          />
        </div>

        <section id="posters" className="mt-16">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-sm uppercase tracking-[0.3em] text-neutral-500">
              Demo posters · store {STORE}
            </h2>
            <span className="text-xs text-neutral-600">
              Each works exactly once. Treasure-hunt priority.
            </span>
          </div>
          <ul className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {posters.map((p) => (
              <li
                key={p.idx}
                className="rounded-xl bg-neutral-900 border border-neutral-800 p-4"
              >
                <Link href={p.url.replace(origin, "")} className="block">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.qr}
                    alt={`Poster ${p.idx}`}
                    className="w-full rounded-md bg-white"
                  />
                  <div className="mt-2 text-xs text-neutral-500 font-mono">
                    poster #{p.idx}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <Principle
            title="Physical presence"
            body="QR is the geofence. You have to be there to see it. No remote claims."
          />
          <Principle
            title="First-come first-served"
            body="Within each source class, strict claim-time ordering. Posters outrank the screen — finding one is harder."
          />
          <Principle
            title="One watch per person"
            body="Queue position binds to a phone-number hash. Second claim from the same number returns the existing ticket."
          />
        </section>

        <footer className="mt-16 text-xs text-neutral-600 leading-relaxed">
          Demo notes: SMS is mocked — the OTP is shown on the verification
          screen. Storage is in-memory; restart the dev server to reset.
          Cookie/Fingerprint/Passkey layers and Supabase persistence are
          deferred follow-ups.
        </footer>
      </section>
    </main>
  );
}

function DemoCard({
  title,
  sub,
  href,
  tone,
}: {
  title: string;
  sub: string;
  href: string;
  tone: string;
}) {
  return (
    <Link
      href={href}
      className={`block rounded-xl border ${tone} p-5 transition-transform hover:-translate-y-0.5`}
    >
      <div className="text-base font-medium">{title}</div>
      <div className="text-xs text-neutral-400 mt-1">{sub}</div>
    </Link>
  );
}

function Principle({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-lg border border-neutral-900 p-4">
      <div className="text-xs uppercase tracking-[0.2em] text-neutral-500">
        {title}
      </div>
      <p className="mt-2 text-neutral-300 leading-relaxed">{body}</p>
    </div>
  );
}
