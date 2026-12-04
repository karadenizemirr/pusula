"use server";
import { revalidatePath } from "next/cache";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { getOccupancy } from "@/lib/data";
import { todayISO } from "@/lib/format";

export type ScanResult =
  | { result: "checked_in"; name: string; member_id?: string; days_left?: number; detail?: string; warning?: string | null; hall: string }
  | { result: "checked_out"; name: string; member_id?: string; minutes?: number; detail?: string }
  | { result: "denied"; name: string; member_id?: string; detail: string; freeze_id?: string }
  | { result: "not_found" }
  | { result: "error"; message: string };

export async function scan(code: string, hall: "odak" | "meydan"): Promise<ScanResult> {
  if (!code.trim()) return { result: "error", message: "Kod boş." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_in_out", { p_code: code.trim(), p_hall: hall });
  if (error) return { result: "error", message: error.message };
  revalidatePath("/");
  revalidatePath("/kasa");
  return { ...(data as object), hall } as ScanResult;
}

export async function sellSingleEntry(formData: FormData): Promise<{ ok: true; qr: string; code: string; free: boolean } | { ok: false; message: string }> {
  const supabase = await createClient();
  const occ = await getOccupancy();
  const { data: stop } = await supabase.from("settings").select("value").eq("key", "single_entry_stop_pct").maybeSingle();
  if (occ.pct >= Number(stop?.value ?? 90)) return { ok: false, message: `Doluluk %${occ.pct}. Tek giriş satışı durduruldu.` };

  const { data: pkg } = await supabase.from("packages").select("id, price").eq("code", "tek_giris").single();
  if (!pkg) return { ok: false, message: "Tek giriş paketi bulunamadı." };
  // Açılış kampanyası: sitedeki açılış tarihinden itibaren 30 gün tek giriş ücretsiz
  const { data: site } = await supabase.from("settings").select("value").eq("key", "site").maybeSingle();
  const opening = (site?.value as { opening_date?: string | null } | null)?.opening_date;
  const today = todayISO();
  let free = false;
  if (opening) {
    const start = new Date(opening).toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
    const end = new Date(new Date(`${start}T12:00:00+03:00`).getTime() + 29 * 86400000).toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" });
    free = today >= start && today <= end;
  }
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase.from("memberships").insert({
    package_id: pkg.id, list_price: pkg.price, total: free ? 0 : pkg.price,
    discount_reason: free ? "Açılış ayı: tek giriş ücretsiz" : null,
    payment: String(formData.get("payment") || "card"),
    pos_receipt_no: String(formData.get("pos") || "") || null,
    starts_on: today, ends_on: today, sold_by: user?.id,
  }).select("ticket_code").single();
  if (error || !data) return { ok: false, message: error?.message ?? "Kayıt başarısız." };
  const qr = await QRCode.toDataURL(data.ticket_code!, { margin: 1, width: 220 });
  revalidatePath("/");
  return { ok: true, qr, code: data.ticket_code!, free };
}

export async function endFreezeNow(freezeId: string, code: string, hall: "odak" | "meydan"): Promise<ScanResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("end_freeze", { p_id: freezeId });
  if (error) return { result: "error", message: error.message };
  return scan(code, hall);
}
