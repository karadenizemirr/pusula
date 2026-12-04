"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { addDays, todayISO } from "@/lib/format";
import { isAdmin } from "@/lib/auth";

async function sellLocker(member_id: string, starts_on: string, payment: string, pos: string | null) {
  const supabase = await createClient();
  const { data: pkg } = await supabase.from("packages").select("id, price, duration_days").eq("code", "dolap").single();
  if (!pkg) throw new Error("Dolap paketi bulunamadı.");
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase.from("memberships").insert({
    member_id, package_id: pkg.id, list_price: pkg.price, total: pkg.price, payment, pos_receipt_no: pos,
    starts_on, ends_on: addDays(starts_on, (pkg.duration_days ?? 30) - 1), sold_by: user?.id,
  }).select("id").single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

export async function assignLocker(_: unknown, formData: FormData) {
  const code = String(formData.get("code"));
  const member_id = String(formData.get("member_id") || "");
  const payment = String(formData.get("payment") || "card");
  const pos = String(formData.get("pos") || "").trim() || null;
  if (!member_id) return { error: "Üye seçin." };
  if (payment !== "transfer" && !pos) return { error: "POS fiş numarasını girin." };
  try {
    const supabase = await createClient();
    const { data: l } = await supabase.from("lockers").select("membership_id, memberships(ends_on)").eq("code", code).single();
    const curEnd = (l?.memberships as unknown as { ends_on: string } | null)?.ends_on;
    if (l?.membership_id && curEnd && curEnd >= todayISO()) return { error: "Bu dolap dolu." };
    const id = await sellLocker(member_id, todayISO(), payment, pos);
    await supabase.from("lockers").update({ membership_id: id }).eq("code", code);
  } catch (e) { return { error: (e as Error).message }; }
  revalidatePath("/dolaplar");
  return { ok: `${code} kiralandı · 300 ₺` };
}

export async function renewLocker(formData: FormData) {
  const supabase = await createClient();
  const code = String(formData.get("code"));
  const { data: l } = await supabase.from("lockers").select("memberships(member_id, ends_on)").eq("code", code).single();
  const ms = l?.memberships as unknown as { member_id: string; ends_on: string } | null;
  if (!ms) return;
  const start = ms.ends_on >= todayISO() ? addDays(ms.ends_on, 1) : todayISO();
  const id = await sellLocker(ms.member_id, start, String(formData.get("payment") || "card"), String(formData.get("pos") || "") || null);
  await supabase.from("lockers").update({ membership_id: id }).eq("code", code);
  revalidatePath("/dolaplar");
}

export async function releaseLocker(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("lockers").update({ membership_id: null }).eq("code", String(formData.get("code")));
  revalidatePath("/dolaplar");
}

/** Örn. önek "D", 1–20 → D-01 … D-20. Var olan kodlar atlanır. */
export async function addLockers(_: unknown, f: FormData) {
  if (!(await isAdmin())) return { error: "Dolap eklemeyi yalnızca yönetici yapabilir." };
  const prefix = String(f.get("prefix") || "D").trim().toUpperCase().slice(0, 4);
  const a = Number(f.get("from")), b = Number(f.get("to") || f.get("from"));
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a || b - a > 99) return { error: "Numara aralığı hatalı (en fazla 100 dolap)." };
  const codes = Array.from({ length: b - a + 1 }, (_, i) => `${prefix}-${String(a + i).padStart(2, "0")}`);
  const supabase = await createClient();
  const { error } = await supabase.from("lockers").upsert(codes.map((code) => ({ code })), { onConflict: "code", ignoreDuplicates: true });
  if (error) return { error: "Eklenemedi: " + error.message };
  revalidatePath("/dolaplar");
  return { ok: `${codes[0]}${codes.length > 1 ? ` – ${codes[codes.length - 1]}` : ""} eklendi.` };
}

export async function deleteLocker(f: FormData) {
  if (!(await isAdmin())) return;
  const supabase = await createClient();
  await supabase.from("lockers").delete().eq("code", String(f.get("code"))).is("membership_id", null);
  revalidatePath("/dolaplar");
}
