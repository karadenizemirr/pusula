import { createClient } from "@/lib/supabase/server";
import { Button, Card, CardTitle, PageHeader, inputCls } from "@/components/ui";
import { tl } from "@/lib/format";
import { updatePackage } from "./actions";

export const dynamic = "force-dynamic";

export default async function Paketler() {
  const supabase = await createClient();
  const [{ data: pkgs }, { data: admin }] = await Promise.all([
    supabase.from("packages").select("*").order("sort"),
    supabase.rpc("is_admin"),
  ]);
  return (
    <>
      <PageHeader title="Paketler ve fiyatlar" sub={admin ? "Fiyatı değiştirip kaydedin. Alınmış paketler eski fiyatla devam eder." : "Fiyatları yalnızca yönetici değiştirebilir."} />
      <Card className="p-2">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead><tr className="text-[12.5px] tracking-wide text-muted">{["PAKET", "FİYAT", "SÜRE", "DONDURMA", "İNDİRİM", "TAKSİT", "SATIŞTA", ""].map((h) => <th key={h} scope="col" className="whitespace-nowrap border-b-[1.5px] border-line px-3.5 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {pkgs?.map((p) => (
                <tr key={p.id} className="text-[14.5px]">
                  <td className="border-b border-soft px-3.5 py-3 font-semibold">{p.name}</td>
                  <td className="border-b border-soft px-3.5 py-3">
                    {admin ? <input form={`f-${p.id}`} name="price" type="number" defaultValue={Number(p.price)} aria-label={`${p.name} fiyatı`} className={inputCls + " max-w-32"} /> : tl(p.price)}
                    {p.member_price && <span className="block text-[13px] text-muted">Üyeye {tl(p.member_price)}</span>}
                  </td>
                  <td className="border-b border-soft px-3.5 py-3">{p.duration_days ? `${p.duration_days} gün` : p.kind === "single_entry" ? "Gün sonu" : p.kind === "room_hourly" ? "Saatlik" : "—"}</td>
                  <td className="border-b border-soft px-3.5 py-3">{p.freeze_days ? `${p.freeze_days} gün` : "—"}</td>
                  <td className="border-b border-soft px-3.5 py-3">{p.discountable ? "Var (≤ %20)" : "İndirimsiz"}</td>
                  <td className="border-b border-soft px-3.5 py-3">{p.max_installments > 1 ? `${p.max_installments} taksit` : "Peşin"}</td>
                  <td className="border-b border-soft px-3.5 py-3">
                    {admin ? <input form={`f-${p.id}`} type="checkbox" name="on_sale" defaultChecked={p.on_sale} aria-label={`${p.name} satışta`} className="size-5 accent-brand" /> : p.on_sale ? "Evet" : "Hayır"}
                  </td>
                  <td className="border-b border-soft px-3.5 py-3 text-right">
                    {admin && <form id={`f-${p.id}`} action={updatePackage}><input type="hidden" name="id" value={p.id} /><Button>Kaydet</Button></form>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card><CardTitle>İndirim kuralları</CardTitle><p className="text-[14.5px] leading-7">İndirimler birleşmez, en fazla %20. Yıllık, Hedef Paketi ve tek giriş indirimsizdir. Açılış öncesi kayıt: ilk ay %10.</p></Card>
    </>
  );
}
