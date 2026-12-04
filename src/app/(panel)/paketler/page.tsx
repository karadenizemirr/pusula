import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { SYSTEM_PACKAGES } from "@/lib/ops";
import { PackagesBoard, type Pkg } from "./board";

export const dynamic = "force-dynamic";

export default async function Paketler() {
  const supabase = await createClient();
  const [{ data: pkgs }, { data: admin }, { data: used }] = await Promise.all([
    supabase.from("packages").select("id, code, name, kind, price, member_price, duration_days, freeze_days, discountable, max_installments, on_sale, sort").order("sort").order("created_at"),
    supabase.rpc("is_admin"),
    supabase.from("memberships").select("package_id"),
  ]);
  const usage = new Map<string, number>();
  used?.forEach((u) => usage.set(u.package_id, (usage.get(u.package_id) ?? 0) + 1));
  const list: Pkg[] = (pkgs ?? []).map((p) => ({ ...p, price: Number(p.price), member_price: p.member_price == null ? null : Number(p.member_price), sold: usage.get(p.id) ?? 0, system: SYSTEM_PACKAGES.includes(p.code) }));
  return (
    <>
      <PageHeader title="Paketler ve fiyatlar" sub={admin ? "Üyelik, giriş kartı, kulüp ve dolap paketleri. Sıralama kasadaki sırayı belirler." : "Paketleri yalnızca yönetici değiştirebilir."} />
      <PackagesBoard pkgs={list} admin={!!admin} />
      <Card><CardTitle sub="İndirim kodları ve oranları Ayarlar sayfasında. İndirimler birleşmez; indirimsiz paketlere uygulanmaz. Sitede göstermek için Web sitesi › Fiyat ve menü.">İndirimler ve site</CardTitle></Card>
    </>
  );
}
