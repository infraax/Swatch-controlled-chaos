import { NextResponse } from "next/server";
import { releaseTicket } from "@/lib/store";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ store: string }> },
) {
  await params;
  const { ticketId } = (await req.json()) as { ticketId: string };
  const t = releaseTicket(ticketId);
  if (!t) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
