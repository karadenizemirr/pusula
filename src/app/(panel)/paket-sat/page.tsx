import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { todayISO } from "@/lib/format";
import { SellForm } from "./form";

export const dynamic = "force-dynamic";

export default async function PaketSat({ searchParams }: { searchParams: Promise<{ uye?: string }> }) {
  const { uye } = await searchParams;
  const supabase = await createClient();
  const [{ data: pkgs }, { data: member }, { data: members }] = await Promise.all([
    supabase.from("packages").select("id, name, price, duration_days, freeze_days, discountable, max_installments").eq("on_sale", true).in("kind", ["membership", "combo", "locker"]).order("sort"),
    uye ? supabase.from("members").select("id, full_name, member_no").eq("id", uye).maybeSingle() : Promise.resolve({ data: null }),
    uye ? Promise.resolve({ data: [] }) : supabase.from("members").select("id, full_name, member_no").order("full_name").limit(500),
  ]);
  return (
    <>
      <PageHeader title="Paket sat" sub="Kasa › Paket sat" />
      <SellForm pkgs={(pkgs ?? []).map((p) => ({ ...p, price: Number(p.price) }))} member={member} members={members ?? []} today={todayISO()} />
    </>
  );
}
