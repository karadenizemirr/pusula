import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { addDays, todayISO } from "@/lib/format";
import { currentStaff } from "@/lib/auth";
import { capOf, type Discount } from "@/lib/ops";
import { SellForm } from "./form";

export const dynamic = "force-dynamic";

export default async function PaketSat({ searchParams }: { searchParams: Promise<{ uye?: string; paket?: string }> }) {
  const { uye, paket } = await searchParams;
  const supabase = await createClient();
  const today = todayISO();
  const [{ data: pkgs }, { data: member }, { data: settings }, activeCount, me] = await Promise.all([
    supabase.from("packages").select("id, code, name, kind, price, duration_days, freeze_days, discountable, max_installments").eq("on_sale", true).in("kind", ["membership", "combo", "club"]).order("sort"),
    uye ? supabase.from("member_overview").select("id, full_name, member_no, phone, display_status, package_name, ends_on, days_left").eq("id", uye).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("settings").select("key, value").in("key", ["discounts", "member_cap", "referral_bonus_days"]),
    supabase.from("member_overview").select("id", { count: "exact", head: true }).in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]),
    currentStaff(),
  ]);
  const get = (k: string) => settings?.find((s) => s.key === k)?.value;
  const cap = capOf(get("member_cap"));
  const hasCurrent = !!member && ["Aktif", "Bitiyor", "Donduruldu"].includes(member.display_status);
  const suggestedStart = hasCurrent && member?.ends_on && member.ends_on >= today ? addDays(member.ends_on, 1) : today;
  return (
    <>
      <PageHeader title="Paket sat" sub="Üyelik, yıllık ve Hedef Paketi satışı" crumb={uye ? { href: `/uyeler/${uye}`, label: "Üye kartı" } : { href: "/uyeler", label: "Üyeler" }} />
      <SellForm
        pkgs={(pkgs ?? []).map((p) => ({ ...p, price: Number(p.price) }))}
        member={member} today={today} suggestedStart={suggestedStart} initialPkg={paket}
        discounts={(get("discounts") as Discount[]) ?? []} referralDays={Number(get("referral_bonus_days") ?? 7)}
        cap={cap} active={activeCount.count ?? 0} hasCurrent={hasCurrent} admin={me?.role === "admin"} />
    </>
  );
}
