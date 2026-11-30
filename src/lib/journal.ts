import { createClient } from "@/lib/supabase/server";
import { addDays, todayISO } from "@/lib/format";
import { dayStart } from "@/lib/ops";

export const RANGES = [{ k: "bugun", l: "Bugün", d: 1 }, { k: "7", l: "7 gün", d: 7 }, { k: "30", l: "30 gün", d: 30 }, { k: "90", l: "90 gün", d: 90 }];
export function rangeOf(k?: string) {
  const r = RANGES.find((x) => x.k === k) ?? RANGES[2];
  const today = todayISO();
  const fromDay = addDays(today, -(r.d - 1));
  return { ...r, fromDay, today, from: dayStart(fromDay) };
}

export type PkgSale = { id: string; created_at: string; total: number; list_price: number; discount_pct: number; discount_code: string | null; payment: string; installments: number; pos_receipt_no: string | null; status: string; starts_on: string; ends_on: string; refund_amount: number | null; refunded_at: string | null; refund_method: string | null; refund_reason: string | null; members: { id: string; full_name: string; member_no: number } | null; packages: { name: string; kind: string } | null; seller: { full_name: string } | null };
export type AdSale = { id: string; receipt_no: number; created_at: string; total: number; payment: string; pos_receipt_no: string | null; status: string; void_reason: string | null; members: { id: string; full_name: string } | null; sale_items: { name: string; qty: number; category: string; line_total: number }[]; seller: { full_name: string } | null };

export async function loadJournal(from: string) {
  const supabase = await createClient();
  const [p, a, r] = await Promise.all([
    supabase.from("memberships").select("id, created_at, total, list_price, discount_pct, discount_code, payment, installments, pos_receipt_no, status, starts_on, ends_on, refund_amount, refunded_at, refund_method, refund_reason, members!memberships_member_id_fkey(id, full_name, member_no), packages(name, kind), seller:staff!memberships_sold_by_fkey(full_name)").gte("created_at", from).order("created_at", { ascending: false }).limit(5000),
    supabase.from("sales").select("id, receipt_no, created_at, total, payment, pos_receipt_no, status, void_reason, members(id, full_name), sale_items(name, qty, category, line_total), seller:staff!sales_created_by_fkey(full_name)").gte("created_at", from).order("created_at", { ascending: false }).limit(5000),
    supabase.from("memberships").select("id, created_at, total, list_price, discount_pct, discount_code, payment, installments, pos_receipt_no, status, starts_on, ends_on, refund_amount, refunded_at, refund_method, refund_reason, members!memberships_member_id_fkey(id, full_name, member_no), packages(name, kind), seller:staff!memberships_refunded_by_fkey(full_name)").gte("refunded_at", from).order("refunded_at", { ascending: false }).limit(2000),
  ]);
  return { pkg: (p.data ?? []) as unknown as PkgSale[], ad: (a.data ?? []) as unknown as AdSale[], refunds: (r.data ?? []) as unknown as PkgSale[], error: p.error?.message || a.error?.message || r.error?.message };
}
