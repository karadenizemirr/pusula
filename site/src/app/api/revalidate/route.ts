import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
// Panel içerik kaydettiğinde siteyi anında günceller.
export async function POST(req: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || req.headers.get("x-revalidate-secret") !== secret) return NextResponse.json({ ok: false }, { status: 401 });
  revalidateTag("site");
  return NextResponse.json({ ok: true });
}
