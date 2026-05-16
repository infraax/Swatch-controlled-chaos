import { NextResponse } from "next/server";
import { callNext } from "@/lib/store";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ store: string }> },
) {
  const { store } = await params;
  const ticket = callNext(store);
  if (!ticket) {
    return NextResponse.json({ error: "queue_empty" }, { status: 404 });
  }
  return NextResponse.json({ ticketId: ticket.id });
}
