"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { currentStaff } from "@/lib/auth";
import { capOf, type Discount } from "@/lib/ops";
import { addDays, todayISO } from "@/lib/format";
import { previewMember, previewSell } from "./preview";

const PREVIEW = process.env.PANEL_PREVIEW === "1" && process.env.NODE_ENV !== "production";

export type MemberSummary = {
  id: string; membership_id: string | null; full_name: string; member_no: number; phone: string; exam: string | null; display_status: string;
  package_name: string | null; ends_on: string | null; days_left: number | null; freeze_days_left: number | null;
  last_visit_at: string | null; created_at: string; guardian_phone: string | null;
  inside: { hall: string; since: string } | null;
  visits: { at: string; out: string | null; hall: string }[];
  week_minutes: number; visits30: number;
  due: { count: number; sum: number; overdue: number };
  notes: { body: string; kind: string; at: string }[];
};

/** Çekmecede gösterilecek kısa üye özeti */
export async function memberSummary(id: string): Promise<MemberSummary | null> {
  if (PREVIEW) return previewMember(id);
  const supabase = await createClient();
  const today = todayISO();
  const { data: m } = await supabase.from("member_overview")
    .select("id, membership_id, full_name, member_no, phone, exam, display_status, package_name, ends_on, days_left, freeze_days_left, last_visit_at, created_at, guardian_phone")
    .eq("id", id).maybeSingle();
  if (!m) return null;
  const since30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const [{ data: visits }, { data: plans }, { data: notes }] = await Promise.all([
    supabase.from("visits").select("checked_in_at, checked_out_at, hall").eq("member_id", id).gte("checked_in_at", since30).order("checked_in_at", { ascending: false }),
    supabase.from("payment_plans").select("amount, due_on, memberships!inner(member_id)").eq("memberships.member_id", id).is("paid_at", null),
    supabase.from("member_notes").select("body, kind, created_at").eq("member_id", id).order("created_at", { ascending: false }).limit(3),
  ]);
  const v = visits ?? [];
  const mins = (x: { checked_in_at: string; checked_out_at: string | null }) => ((x.checked_out_at ? new Date(x.checked_out_at) : new Date()).getTime() - new Date(x.checked_in_at).getTime()) / 6e4;
  const weekAgo = Date.now() - 7 * 864e5;
  const open = v.find((x) => !x.checked_out_at);
  const p = plans ?? [];
  return {
    ...(m as Omit<MemberSummary, "inside" | "visits" | "week_minutes" | "visits30" | "due" | "notes">),
    inside: open ? { hall: open.hall, since: open.checked_in_at } : null,
    visits: v.slice(0, 5).map((x) => ({ at: x.checked_in_at, out: x.checked_out_at, hall: x.hall })),
    week_minutes: Math.round(v.filter((x) => new Date(x.checked_in_at).getTime() > weekAgo).reduce((a, x) => a + mins(x), 0)),
    visits30: v.length,
    due: { count: p.length, sum: p.reduce((a, x) => a + Number(x.amount), 0), overdue: p.filter((x) => x.due_on < today).length },
    notes: (notes ?? []).map((n) => ({ body: n.body, kind: n.kind, at: n.created_at })),
  };
}

export type SellPkg = { id: string; code: string; name: string; kind: string; price: number; duration_days: number | null; freeze_days: number; discountable: boolean; max_installments: number };
export type SellContext = {
  pkgs: SellPkg[]; today: string; suggestedStart: string; discounts: Discount[]; referralDays: number;
  cap: number | null; active: number; hasCurrent: boolean; admin: boolean;
  member: { id: string; full_name: string; member_no: number; phone: string; display_status: string; package_name: string | null; days_left: number | null; ends_on: string | null } | null;
};

/** Paket satış penceresi için gereken her şey (paket-sat sayfasıyla aynı kurallar) */
export async function sellContext(memberId?: string | null): Promise<SellContext> {
  if (PREVIEW) return previewSell(memberId);
  const supabase = await createClient();
  const today = todayISO();
  const [{ data: pkgs }, { data: member }, { data: settings }, activeCount, me] = await Promise.all([
    supabase.from("packages").select("id, code, name, kind, price, duration_days, freeze_days, discountable, max_installments").eq("on_sale", true).in("kind", ["membership", "combo", "club"]).order("sort"),
    memberId ? supabase.from("member_overview").select("id, full_name, member_no, phone, display_status, package_name, ends_on, days_left").eq("id", memberId).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("settings").select("key, value").in("key", ["discounts", "member_cap", "referral_bonus_days"]),
    supabase.from("member_overview").select("id", { count: "exact", head: true }).in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]),
    currentStaff(),
  ]);
  const get = (k: string) => settings?.find((s) => s.key === k)?.value;
  const hasCurrent = !!member && ["Aktif", "Bitiyor", "Donduruldu"].includes(member.display_status);
  return {
    pkgs: (pkgs ?? []).map((p) => ({ ...p, price: Number(p.price) })),
    member: member ?? null, today,
    suggestedStart: hasCurrent && member?.ends_on && member.ends_on >= today ? addDays(member.ends_on, 1) : today,
    discounts: (get("discounts") as Discount[]) ?? [], referralDays: Number(get("referral_bonus_days") ?? 7),
    cap: capOf(get("member_cap")), active: activeCount.count ?? 0, hasCurrent, admin: me?.role === "admin",
  };
}

/** Dondurma: kurallar üye kartındakiyle aynı; hata olursa yönlendirmek yerine mesaj döner */
export async function freezeQuick(input: { member_id: string; membership_id: string; starts_on: string; days: number }): Promise<{ ok: true; ends_on: string } | { ok: false; message: string }> {
  if (PREVIEW) return { ok: true, ends_on: input.starts_on };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { membership_id, member_id, starts_on, days } = input;
  const { data: ms } = await supabase.from("memberships").select("freeze_days_left, ends_on").eq("id", membership_id).single();
  const { count: overlap } = await supabase.from("freezes").select("id", { count: "exact", head: true }).eq("membership_id", membership_id).eq("status", "approved").gte("ends_on", starts_on);
  if (overlap) return { ok: false, message: "Bu üyelikte süren ya da planlanmış bir dondurma var." };
  if (!ms || days < 3 || days > ms.freeze_days_left) return { ok: false, message: `Dondurma en az 3 gün, en fazla kalan hak (${ms?.freeze_days_left ?? 0} gün) kadar olabilir.` };
  const end = new Date(starts_on + "T00:00:00Z"); end.setUTCDate(end.getUTCDate() + days - 1);
  const newEnd = new Date(ms.ends_on + "T00:00:00Z"); newEnd.setUTCDate(newEnd.getUTCDate() + days);
  const { error } = await supabase.from("freezes").insert({ membership_id, starts_on, ends_on: end.toISOString().slice(0, 10), status: "approved", decided_by: user?.id });
  if (error) return { ok: false, message: error.message };
  await supabase.from("memberships").update({ freeze_days_left: ms.freeze_days_left - days, ends_on: newEnd.toISOString().slice(0, 10) }).eq("id", membership_id);
  revalidatePath(`/uyeler/${member_id}`);
  revalidatePath("/");
  return { ok: true, ends_on: newEnd.toISOString().slice(0, 10) };
}
