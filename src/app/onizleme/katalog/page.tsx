import { notFound } from "next/navigation";
import { Shell } from "@/components/sidebar";
import { PageHeader } from "@/components/ui";
import { PackagesBoard, type Pkg } from "@/app/(panel)/paketler/board";
import { ProductsBoard, type Product } from "@/app/(panel)/urunler/board";

export default async function OnizlemeKatalog({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  if (process.env.PANEL_PREVIEW !== "1" || process.env.NODE_ENV === "production") notFound();
  const { s } = await searchParams;
  async function clock() { "use server"; }
  const P = (o: Partial<Pkg> & { id: string; name: string; kind: string; price: number }): Pkg => ({ code: o.id, member_price: null, duration_days: 30, freeze_days: 0, discountable: true, max_installments: 1, on_sale: true, sold: 0, system: false, ...o });
  const pkgs = [
    P({ id: "tek_giris", name: "Tek giriş", kind: "single_entry", price: 200, duration_days: 1, discountable: false, sold: 214, system: true }),
    P({ id: "kart10", name: "10'lu giriş kartı", kind: "single_entry", price: 1800, duration_days: 60, sold: 31 }),
    P({ id: "aylik", name: "Aylık", kind: "membership", price: 4000, freeze_days: 7, sold: 58 }),
    P({ id: "sabah", name: "Sabah üyeliği", kind: "membership", price: 2500, sold: 12 }),
    P({ id: "yillik", name: "Yıllık", kind: "membership", price: 36000, duration_days: 365, freeze_days: 30, max_installments: 10, sold: 9 }),
    P({ id: "kulup", name: "Sezonluk kulüp", kind: "club", price: 15000, duration_days: null, max_installments: 6, discountable: false, sold: 14 }),
    P({ id: "dolap", name: "Dolap", kind: "locker", price: 300, sold: 22, system: true }),
    P({ id: "eski", name: "Açılış haftası", kind: "membership", price: 3000, on_sale: false, sold: 4 }),
  ];
  const R = (o: Partial<Product> & { id: string; name: string; category: string; price: number }): Product => ({ member_price: null, cost: null, unit: "adet", on_sale: true, track_stock: false, stock: null, min_stock: null, used: true, ...o });
  const products = [
    R({ id: "1", name: "Filtre kahve", category: "bar", unit: "bardak", price: 60, member_price: 45, cost: 12 }),
    R({ id: "2", name: "Latte", category: "bar", unit: "bardak", price: 90, member_price: 75, cost: 24 }),
    R({ id: "3", name: "Çay", category: "bar", unit: "bardak", price: 20, member_price: 15, cost: 3 }),
    R({ id: "4", name: "Su 0,5 L", category: "atistirmalik", price: 15, cost: 6, track_stock: true, stock: 4, min_stock: 12 }),
    R({ id: "5", name: "Gofret", category: "atistirmalik", price: 25, cost: 14, track_stock: true, stock: 46, min_stock: 10 }),
    R({ id: "6", name: "Kurşun kalem", category: "kirtasiye", price: 20, cost: 7, track_stock: true, stock: 30, min_stock: 5 }),
    R({ id: "7", name: "A4 fotokopi", category: "fotokopi", unit: "sayfa", price: 3, member_price: 2 }),
    R({ id: "8", name: "Optik form", category: "kirtasiye", price: 10, on_sale: false }),
  ];
  return (
    <Shell name="Emirhan Karadeniz" role="admin" onShift="08.24" clockAction={clock} occ={{ inside: 31, total: 72, pct: 43, odak: 24, meydan: 7, capOdak: 48, capMeydan: 24 }}>
      {s === "urun" ? <><PageHeader title="Ürünler" sub="Adisyonda satılan bar, atıştırmalık, kırtasiye ve fotokopi kalemleri" /><ProductsBoard products={products} admin /></>
        : <><PageHeader title="Paketler ve fiyatlar" sub="Üyelik, giriş kartı, kulüp ve dolap paketleri. Sıralama kasadaki sırayı belirler." /><PackagesBoard pkgs={pkgs} admin /></>}
    </Shell>
  );
}
