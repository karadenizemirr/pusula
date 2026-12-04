import { NextResponse } from "next/server";
import { rpc } from "@/lib/data";
export async function POST(req: Request) {
  try {
    const b = await req.json();
    const kind = ["view", "lead", "whatsapp", "share", "like"].includes(b.kind) ? b.kind : null;
    if (kind && !/bot|crawl|spider|preview/i.test(req.headers.get("user-agent") ?? "")) {
      await rpc("web_track", { p_kind: kind, p_path: String(b.path ?? "/").slice(0, 120), p_ref: String(b.ref ?? "").slice(0, 120) || null }, false);
    }
  } catch {}
  return new NextResponse(null, { status: 204 });
}
