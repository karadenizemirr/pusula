import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/ui";
import { DigitalBoard, type Digital } from "./board";

export const dynamic = "force-dynamic";

export default async function Dijital() {
  const supabase = await createClient();
  const { data } = await supabase.from("digital_products").select("*").order("sort").order("name");
  const items: Digital[] = (data ?? []).map((d) => ({ ...d, price: d.price == null ? null : Number(d.price) }));
  return (
    <>
      <PageHeader title="Dijital paketler" sub="Pusula'da satışı yapılan dijital eğitim ürünleri (ÜçDörtBeş All Star, Kunduz…)" />
      <DigitalBoard items={items} />
    </>
  );
}
