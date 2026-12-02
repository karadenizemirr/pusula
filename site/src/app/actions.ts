"use server";
import { revalidateTag } from "next/cache";
import { rpc } from "@/lib/data";

export type FormState = { ok?: boolean; error?: string; duplicate?: boolean } | null;

export async function submitLead(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: true }; // bal küpü: botlar bu gizli alanı doldurur
  const age = Date.now() - Number(f.get("t") || 0);
  if (age < 2500) return { error: "Lütfen formu kontrol edip tekrar gönder." };
  try {
    const r = await rpc<{ ok: boolean; duplicate?: boolean }>("submit_lead", {
      p_name: String(f.get("name") ?? ""), p_phone: String(f.get("phone") ?? ""), p_exam: String(f.get("exam") ?? "") || null,
      p_interest: String(f.get("interest") ?? "") || null, p_guardian: String(f.get("guardian") ?? "") || null, p_source: "web", p_kvkk: f.get("kvkk") === "on",
    }, false);
    await rpc("web_track", { p_kind: "lead", p_path: "/#onkayit", p_ref: null }, false).catch(() => null);
    return { ok: true, duplicate: r.duplicate };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function registerEvent(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: true };
  try {
    const r = await rpc<{ ok: boolean; duplicate?: boolean }>("web_register_event", {
      p_event: String(f.get("event") ?? ""), p_name: String(f.get("name") ?? ""), p_phone: String(f.get("phone") ?? ""), p_kvkk: f.get("kvkk") === "on",
    }, false);
    revalidateTag("site");
    return { ok: true, duplicate: r.duplicate };
  } catch (e) { return { error: (e as Error).message }; }
}
