import { NextResponse } from "next/server";
import { issuePaperTicket } from "@/lib/store";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ store: string }> },
) {
  const { store } = await params;
  const ticket = issuePaperTicket(store);
  return NextResponse.json({ ticketId: ticket.id });
}
