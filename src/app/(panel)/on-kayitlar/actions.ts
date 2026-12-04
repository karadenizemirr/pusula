"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/auth";
import { rpcError } from "@/lib/ops";

export async function addLead(_: unknown, f: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_lead", {
    p_name: String(f.get("full_name") || ""), p_phone: String(f.get("phone") || ""), p_exam: String(f.get("exam") || "") || null,
    p_interest: String(f.get("interest") || "") || null, p_guardian: String(f.get("guardian_phone") || "") || null,
    p_source: String(f.get("source") || "panel"), p_kvkk: f.get("kvkk") === "on",
  });
  if (error) return { error: rpcError(error.message) };
  if ((data as { duplicate?: boolean }).duplicate) return { error: "Bu telefonla son 24 saatte ön kayıt alınmış." };
  const status = String(f.get("status") || "new");
  if (status === "waitlist") await supabase.from("leads").update({ status: "waitlist" }).eq("id", (data as { id: string }).id);
  revalidatePath("/on-kayitlar");
  return { ok: "Ön kayıt eklendi." };
}

export async function setLeadStatus(f: FormData) {
  const supabase = await createClient();
  const status = String(f.get("status"));
  await supabase.from("leads").update({ status, ...(status === "contacted" ? { contacted_at: new Date().toISOString() } : {}), note: String(f.get("note") || "") || undefined }).eq("id", String(f.get("id")));
  revalidatePath("/on-kayitlar"); revalidatePath("/");
}

/** Ön kaydı üyeye çevirir (telefon kayıtlıysa mevcut üyeyi bağlar) ve paket satışına götürür */
export async function convertLead(f: FormData) {
  const supabase = await createClient();
  const id = String(f.get("id"));
  const { data: l } = await supabase.from("leads").select("*").eq("id", id).single();
  if (!l) return;
  let memberId: string | null = null;
  const { data: existing } = await supabase.from("members").select("id").eq("phone", l.phone).maybeSingle();
  if (existing) memberId = existing.id;
  else {
    const { data: m, error } = await supabase.from("members").insert({
      full_name: l.full_name, phone: l.phone, exam: l.exam, guardian_phone: l.guardian_phone, is_candidate: true,
      source: l.source, kvkk_accepted_at: l.kvkk_accepted_at,
    }).select("id").single();
    if (error) redirect(`/on-kayitlar?hata=${encodeURIComponent(error.message)}`);
    memberId = m!.id;
  }
  await supabase.from("leads").update({ member_id: memberId, status: "contacted", contacted_at: l.contacted_at ?? new Date().toISOString() }).eq("id", id);
  revalidatePath("/on-kayitlar");
  const pkg = l.interest === "yillik" ? "&paket=yillik" : l.interest === "aylik" ? "&paket=aylik" : "";
  redirect(`/paket-sat?uye=${memberId}${pkg}`);
}

export async function deleteLead(f: FormData) {
  if (!(await isAdmin())) return;
  const supabase = await createClient();
  await supabase.from("leads").delete().eq("id", String(f.get("id")));
  revalidatePath("/on-kayitlar");
}
