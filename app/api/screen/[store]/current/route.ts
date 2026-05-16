import { NextResponse } from "next/server";
import { getOrRotateScreenToken } from "@/lib/store";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ store: string }> },
) {
  const { store } = await params;
  const tok = getOrRotateScreenToken(store);
  return NextResponse.json({
    nonce: tok.nonce,
    expiresAt: tok.expiresAt,
    scanPath: `/scan/screen/${store}/${tok.nonce}`,
  });
}
