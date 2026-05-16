import { notFound } from "next/navigation";
import { getClaim } from "@/lib/store";
import AuthForm from "./auth-form";

export const dynamic = "force-dynamic";

export default async function AuthPage({
  params,
}: {
  params: Promise<{ claim: string }>;
}) {
  const { claim: claimId } = await params;
  const claim = getClaim(claimId);
  if (!claim) notFound();
  return (
    <AuthForm
      claimId={claim.id}
      storeId={claim.storeId}
      source={claim.source}
      demoOtp={claim.otp}
    />
  );
}
