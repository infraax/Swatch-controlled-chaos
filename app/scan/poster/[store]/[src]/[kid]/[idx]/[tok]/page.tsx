import { redirect } from "next/navigation";
import { verifyPosterToken } from "@/lib/hmac";
import { createClaim, isConsumed, tryConsume } from "@/lib/store";
import ScanError from "@/app/scan/_components/scan-error";

export const dynamic = "force-dynamic";

export default async function PosterScanPage({
  params,
}: {
  params: Promise<{
    store: string;
    src: string;
    kid: string;
    idx: string;
    tok: string;
  }>;
}) {
  const { store, kid, idx, tok } = await params;
  const kidNum = Number.parseInt(kid, 10);
  const idxNum = Number.parseInt(idx, 36);
  if (Number.isNaN(kidNum) || Number.isNaN(idxNum)) {
    return <ScanError code="malformed_url" />;
  }
  if (!verifyPosterToken(store, kidNum, idxNum, tok)) {
    return <ScanError code="invalid_token" />;
  }
  const ref = `${kidNum}:${idxNum}`;
  if (isConsumed(store, "poster", ref)) {
    return <ScanError code="already_used" />;
  }
  if (!tryConsume(store, "poster", ref)) {
    return <ScanError code="race_lost" />;
  }
  const claim = createClaim(store, "poster", ref);
  redirect(`/auth/${claim.id}`);
}
