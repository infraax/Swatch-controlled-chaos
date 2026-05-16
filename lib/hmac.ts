import { createHmac, timingSafeEqual } from "node:crypto";
import type { Source } from "./types";

const DEMO_SECRETS: Record<number, string> = {
  1: process.env.HMAC_SECRET_V1 ?? "demo-secret-v1-do-not-use-in-prod",
};

export function activeKid(): number {
  return 1;
}

function secretFor(kid: number): string {
  const s = DEMO_SECRETS[kid];
  if (!s) throw new Error(`unknown kid: ${kid}`);
  return s;
}

function compute(
  storeId: string,
  source: Source,
  kid: number,
  idx: number,
): string {
  const mac = createHmac("sha256", secretFor(kid));
  mac.update(`${storeId}:${source}:${kid}:${idx}`);
  return mac.digest("base64url").slice(0, 22);
}

export function signPosterToken(
  storeId: string,
  idx: number,
  kid: number = activeKid(),
): { token: string; kid: number } {
  return { token: compute(storeId, "poster", kid, idx), kid };
}

export function verifyPosterToken(
  storeId: string,
  kid: number,
  idx: number,
  token: string,
): boolean {
  const expected = compute(storeId, "poster", kid, idx);
  if (expected.length !== token.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

export function buildPosterUrl(
  origin: string,
  storeId: string,
  idx: number,
): string {
  const { token, kid } = signPosterToken(storeId, idx);
  return `${origin}/scan/poster/${storeId}/p/${kid}/${idx.toString(36)}/${token}`;
}
