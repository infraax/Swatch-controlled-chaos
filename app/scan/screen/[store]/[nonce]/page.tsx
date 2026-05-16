import { redirect } from "next/navigation";
import {
  createClaim,
  isConsumed,
  rotateScreenToken,
  tryConsume,
  validateScreenToken,
} from "@/lib/store";
import ScanError from "@/app/scan/_components/scan-error";

export const dynamic = "force-dynamic";

export default async function ScreenScanPage({
  params,
}: {
  params: Promise<{ store: string; nonce: string }>;
}) {
  const { store, nonce } = await params;
  if (!validateScreenToken(store, nonce)) {
    return <ScanError code="invalid_or_expired" />;
  }
  if (isConsumed(store, "screen", nonce)) {
    return <ScanError code="already_used" />;
  }
  if (!tryConsume(store, "screen", nonce)) {
    return <ScanError code="race_lost" />;
  }
  rotateScreenToken(store);
  const claim = createClaim(store, "screen", nonce);
  redirect(`/auth/${claim.id}`);
}
