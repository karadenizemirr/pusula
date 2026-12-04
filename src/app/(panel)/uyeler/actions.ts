"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const MemberSchema = z.object({
  full_name: z.string().trim().min(3, "Ad soyad en az 3 karakter olmalı."),
  phone: z.string().trim().transform((s) => s.replace(/\D/g, "")).refine((s) => s.length >= 10, "Telefon 10 haneli olmalı."),
  exam: z.enum(["YKS", "LGS", "KPSS", "ALES", "DGS", "Diğer"]).optional().or(z.literal("").transform(() => undefined)),
  birth_year: z.coerce.number().int().min(1940).max(2025).optional().or(z.literal("").transform(() => undefined)),
  guardian_phone: z.string().trim().optional(),
  kvkk: z.literal("on", { message: "KVKK aydınlatma metni onayı gerekli." }),
  ranking_consent: z.string().optional(),
  candidate: z.string().optional(),
});

export async function createMember(_: unknown, formData: FormData) {
  const parsed = MemberSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Form hatalı." };
  const d = parsed.data;
  if (d.birth_year && new Date().getFullYear() - d.birth_year < 18 && !d.guardian_phone)
    return { error: "18 yaş altı üyeler için veli telefonu gerekli." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("members").insert({
    full_name: d.full_name, phone: d.phone.slice(-10), exam: d.exam ?? null, birth_year: d.birth_year ?? null,
    guardian_phone: d.guardian_phone?.replace(/\D/g, "") || null, kvkk_accepted_at: new Date().toISOString(),
    ranking_consent: d.ranking_consent === "on", is_candidate: d.candidate === "on", source: "kasa",
  }).select("id").single();
  if (error) return { error: error.code === "23505" ? "Bu telefonla kayıtlı bir üye var." : error.message };
  revalidatePath("/uyeler");
  // Pencereden çağrıldıysa yönlendirme yerine sonucu döndür; pencere sıradaki adıma geçer
  if (formData.get("stay") === "1") return { ok: true as const, id: data.id as string, candidate: d.candidate === "on" };
  redirect(d.candidate === "on" ? `/uyeler/${data.id}` : `/paket-sat?uye=${data.id}`);
}

export async function addNote(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const member_id = String(formData.get("member_id"));
  const body = String(formData.get("body") || "").trim();
  if (!body) return;
  await supabase.from("member_notes").insert({ member_id, body, kind: formData.get("kind") === "warning" ? "warning" : "note", created_by: user?.id });
  revalidatePath(`/uyeler/${member_id}`);
}

export async function reissueQr(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("member_id"));
  const { data: m } = await supabase.from("members").select("card_reissues").eq("id", id).single();
  const secret = Array.from(crypto.getRandomValues(new Uint8Array(18))).map((b) => b.toString(16).padStart(2, "0")).join("");
  await supabase.from("members").update({ qr_secret: secret, card_reissues: (m?.card_reissues ?? 0) + 1, updated_at: new Date().toISOString() }).eq("id", id);
  revalidatePath(`/uyeler/${id}`);
}

export async function freeze(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const membership_id = String(formData.get("membership_id"));
  const member_id = String(formData.get("member_id"));
  const starts_on = String(formData.get("starts_on"));
  const days = Number(formData.get("days"));
  const { data: ms } = await supabase.from("memberships").select("freeze_days_left, ends_on").eq("id", membership_id).single();
  const { count: overlap } = await supabase.from("freezes").select("id", { count: "exact", head: true }).eq("membership_id", membership_id).eq("status", "approved").gte("ends_on", starts_on);
  if (overlap) redirect(`/uyeler/${member_id}?hata=${encodeURIComponent("Bu üyelikte süren ya da planlanmış bir dondurma var.")}`);
  if (!ms || days < 3 || days > ms.freeze_days_left) redirect(`/uyeler/${member_id}?hata=${encodeURIComponent("Dondurma en az 3 gün ve kalan hak kadar olabilir.")}`);
  const end = new Date(starts_on + "T00:00:00Z"); end.setUTCDate(end.getUTCDate() + days - 1);
  const newEnd = new Date(ms.ends_on + "T00:00:00Z"); newEnd.setUTCDate(newEnd.getUTCDate() + days);
  await supabase.from("freezes").insert({ membership_id, starts_on, ends_on: end.toISOString().slice(0, 10), status: "approved", decided_by: user?.id });
  await supabase.from("memberships").update({ freeze_days_left: ms.freeze_days_left - days, ends_on: newEnd.toISOString().slice(0, 10) }).eq("id", membership_id);
  revalidatePath(`/uyeler/${member_id}`);
}

export async function updateMember(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("member_id"));
  const by = String(formData.get("birth_year") || "");
  const { error } = await supabase.from("members").update({
    full_name: String(formData.get("full_name") || "").trim(),
    phone: String(formData.get("phone") || "").replace(/\D/g, "").slice(-10),
    exam: String(formData.get("exam") || "") || null,
    birth_year: by ? Number(by) : null,
    guardian_phone: String(formData.get("guardian_phone") || "").replace(/\D/g, "") || null,
    ranking_consent: formData.get("ranking_consent") === "on",
    updated_at: new Date().toISOString(),
  }).eq("id", id);
  if (error) redirect(`/uyeler/${id}?hata=${encodeURIComponent(error.code === "23505" ? "Bu telefon başka bir üyede kayıtlı." : error.message)}`);
  revalidatePath(`/uyeler/${id}`);
}

export async function decideFreeze(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const id = String(formData.get("id"));
  const approve = formData.get("decision") === "approve";
  const { data: f } = await supabase.from("freezes").select("membership_id, starts_on, ends_on, status").eq("id", id).single();
  if (!f || f.status !== "requested") return;
  if (approve) {
    const days = Math.round((new Date(f.ends_on).getTime() - new Date(f.starts_on).getTime()) / 864e5) + 1;
    const { data: ms } = await supabase.from("memberships").select("freeze_days_left, ends_on").eq("id", f.membership_id).single();
    if (!ms || ms.freeze_days_left < days) {
      await supabase.from("freezes").update({ status: "rejected", decided_by: user?.id }).eq("id", id);
    } else {
      const end = new Date(ms.ends_on + "T00:00:00Z"); end.setUTCDate(end.getUTCDate() + days);
      await supabase.from("memberships").update({ freeze_days_left: ms.freeze_days_left - days, ends_on: end.toISOString().slice(0, 10) }).eq("id", f.membership_id);
      await supabase.from("freezes").update({ status: "approved", decided_by: user?.id }).eq("id", id);
    }
  } else {
    await supabase.from("freezes").update({ status: "rejected", decided_by: user?.id }).eq("id", id);
  }
  revalidatePath("/");
}

export async function refundMembership(_: unknown, f: FormData) {
  const supabase = await createClient();
  const member_id = String(f.get("member_id"));
  const { error } = await supabase.rpc("refund_membership", {
    p_id: String(f.get("membership_id")), p_amount: Number(String(f.get("amount") || "0").replace(",", ".")),
    p_method: String(f.get("method") || "card"), p_reason: String(f.get("reason") || ""),
  });
  if (error) return { error: error.message.replace(/^.*?ERROR:\s*/, "") };
  revalidatePath(`/uyeler/${member_id}`); revalidatePath("/satislar"); revalidatePath("/gun-sonu");
  return { ok: "İade kaydedildi." };
}

export async function endFreeze(formData: FormData) {
  const supabase = await createClient();
  const member_id = String(formData.get("member_id"));
  const { error } = await supabase.rpc("end_freeze", { p_id: String(formData.get("freeze_id")) });
  if (error) redirect(`/uyeler/${member_id}?hata=${encodeURIComponent(error.message)}`);
  revalidatePath(`/uyeler/${member_id}`);
}

export async function forgetMember(f: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_forget_member", { p_id: String(f.get("id")) });
  if (error) redirect(`/uyeler/${String(f.get("id"))}?hata=${encodeURIComponent(error.message)}`);
  revalidatePath("/uyeler");
  redirect(data === "deleted" ? "/uyeler?silindi=1" : `/uyeler/${String(f.get("id"))}`);
}
