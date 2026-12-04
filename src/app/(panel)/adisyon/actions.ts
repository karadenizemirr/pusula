"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { rpcError } from "@/lib/ops";

export type MemberHit = { id: string; full_name: string; member_no: number; phone: string; display_status: string; package_name: string | null; days_left: number | null };

export async function searchMembers(q: string): Promise<MemberHit[]> {
  const s = q.trim();
  if (s.length < 2) return [];
  if (process.env.PANEL_PREVIEW === "1" && process.env.NODE_ENV !== "production")
    return [{ id: "m1", full_name: "Elif Yıldız", member_no: 1042, phone: "5321234567", display_status: "Aktif", package_name: "Aylık", days_left: 18 }, { id: "m2", full_name: "Emre Kaya", member_no: 1043, phone: "5339876543", display_status: "Bitiyor", package_name: "Aylık", days_left: 2 }];
  const supabase = await createClient();
  const digits = s.replace(/\D/g, "");
  let query = supabase.from("member_overview").select("id, full_name, member_no, phone, display_status, package_name, days_left").limit(8);
  if (/^\d+$/.test(s) && s.length <= 6) query = query.eq("member_no", Number(s));
  else if (digits.length >= 4 && digits.length === s.replace(/\s/g, "").length) query = query.ilike("phone", `%${digits.slice(-10)}%`);
  else query = query.ilike("full_name", `%${s}%`);
  const { data } = await query.order("full_name");
  return (data ?? []) as MemberHit[];
}

export async function createSale(input: { member_id: string | null; items: { product_id: string; qty: number }[]; payment: string; pos: string; note: string }) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_sale", {
    p_member: input.member_id, p_items: input.items, p_payment: input.payment, p_pos: input.pos || null, p_note: input.note || null,
  });
  if (error) return { ok: false as const, message: rpcError(error.message) };
  revalidatePath("/adisyon");
  revalidatePath("/gun-sonu");
  return { ok: true as const, ...(data as { id: string; receipt_no: number; total: number; member_price: boolean }) };
}

export async function voidSale(_: unknown, formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_sale", { p_id: String(formData.get("id")), p_reason: String(formData.get("reason") || "") });
  revalidatePath("/adisyon");
  revalidatePath("/satislar");
  if (error) return { error: rpcError(error.message) };
  return { ok: "Adisyon iptal edildi." };
}
