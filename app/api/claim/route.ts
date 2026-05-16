import { NextResponse } from "next/server";
import {
  createClaim,
  isConsumed,
  tryConsume,
  validateScreenToken,
  rotateScreenToken,
} from "@/lib/store";
import { verifyPosterToken } from "@/lib/hmac";
import type { Source } from "@/lib/types";

type Body =
  | {
      kind: "poster";
      storeId: string;
      kid: number;
      idx: number;
      token: string;
    }
  | { kind: "screen"; storeId: string; nonce: string };

export async function POST(req: Request) {
  const body = (await req.json()) as Body;

  if (body.kind === "poster") {
    const { storeId, kid, idx, token } = body;
    if (!verifyPosterToken(storeId, kid, idx, token)) {
      return NextResponse.json({ error: "invalid_token" }, { status: 400 });
    }
    const ref = `${kid}:${idx}`;
    const prior = isConsumed(storeId, "poster" as Source, ref);
    if (prior) {
      return NextResponse.json({ error: "already_used" }, { status: 409 });
    }
    if (!tryConsume(storeId, "poster", ref)) {
      return NextResponse.json({ error: "race_lost" }, { status: 409 });
    }
    const claim = createClaim(storeId, "poster", ref);
    return NextResponse.json({ claimId: claim.id, otp: claim.otp });
  }

  if (body.kind === "screen") {
    const { storeId, nonce } = body;
    if (!validateScreenToken(storeId, nonce)) {
      return NextResponse.json({ error: "invalid_or_expired" }, { status: 400 });
    }
    if (!tryConsume(storeId, "screen", nonce)) {
      return NextResponse.json({ error: "race_lost" }, { status: 409 });
    }
    rotateScreenToken(storeId);
    const claim = createClaim(storeId, "screen", nonce);
    return NextResponse.json({ claimId: claim.id, otp: claim.otp });
  }

  return NextResponse.json({ error: "bad_request" }, { status: 400 });
}
