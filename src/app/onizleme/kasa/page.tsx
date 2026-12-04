import { notFound } from "next/navigation";
import { Shell } from "@/components/sidebar";
import { insideNow } from "@/lib/data";
import { KasaClient } from "@/app/(panel)/kasa/kasa-client";
import { InsideList } from "@/app/(panel)/kasa/inside";
import { Card, CardTitle, PageHeader } from "@/components/ui";

export default async function OnizlemeKasa() {
  if (process.env.PANEL_PREVIEW !== "1" || process.env.NODE_ENV === "production") notFound();
  async function clock() { "use server"; }
  const inside = await insideNow();
  return (
    <Shell name="Emirhan Karadeniz" role="admin" onShift="08.24" clockAction={clock} occ={{ inside: 31, total: 72, pct: 43, odak: 24, meydan: 7, capOdak: 48, capMeydan: 24 }}>
      <PageHeader title="Giriş-çıkış" sub="QR okut, içeridekileri yönet, tek giriş sat" />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <KasaClient />
        <Card><CardTitle sub="Ada dokun: üye kartı açılır">Şu an içeride · {inside.length}</CardTitle><InsideList rows={inside} /></Card>
      </div>
    </Shell>
  );
}
