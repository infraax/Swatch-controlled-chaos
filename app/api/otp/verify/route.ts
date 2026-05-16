import { NextResponse } from "next/server";
import {
  attachClaimPhone,
  consumeClaim,
  createTicket,
  existingTicketForPhone,
  getClaim,
  verifyClaimOtp,
} from "@/lib/store";

export async function POST(req: Request) {
  const { claimId, phone, code } = (await req.json()) as {
    claimId: string;
    phone: string;
    code: string;
  };
  const claim = getClaim(claimId);
  if (!claim) {
    return NextResponse.json({ error: "claim_not_found" }, { status: 404 });
  }
  attachClaimPhone(claimId, phone);
  const result = verifyClaimOtp(claimId, code);
  if (!result.ok) {
    return NextResponse.json({ error: result.reason }, { status: 400 });
  }
  const existing = existingTicketForPhone(claim.storeId, phone);
  if (existing) {
    consumeClaim(claimId);
    return NextResponse.json({
      ticketId: existing.id,
      duplicate: true,
    });
  }
  const ticket = createTicket({
    storeId: claim.storeId,
    source: claim.source,
    phone,
  });
  consumeClaim(claimId);
  return NextResponse.json({ ticketId: ticket.id, duplicate: false });
}
