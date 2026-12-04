import { notFound } from "next/navigation";
import { Shell } from "@/components/sidebar";

/* Yerel önizleme: gerçek sayfa bileşenlerini veritabanı olmadan (boş veriyle) gösterir. Canlıda 404. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const PAGES: Record<string, () => Promise<{ default: (p: any) => any }>> = {
  "adisyon": () => import("@/app/(panel)/adisyon/page"),
  "ayarlar": () => import("@/app/(panel)/ayarlar/page"),
  "dolaplar": () => import("@/app/(panel)/dolaplar/page"),
  "etkinlikler": () => import("@/app/(panel)/etkinlikler/page"),
  "etkinlikler/_id": () => import("@/app/(panel)/etkinlikler/[id]/page"),
  "giderler": () => import("@/app/(panel)/giderler/page"),
  "gun-sonu": () => import("@/app/(panel)/gun-sonu/page"),
  "islem-gecmisi": () => import("@/app/(panel)/islem-gecmisi/page"),
  "kar-zarar": () => import("@/app/(panel)/kar-zarar/page"),
  "kasa": () => import("@/app/(panel)/kasa/page"),
  "kontrol": () => import("@/app/(panel)/kontrol/page"),
  "masalar": () => import("@/app/(panel)/masalar/page"),
  "mesajlar": () => import("@/app/(panel)/mesajlar/page"),
  "on-kayitlar": () => import("@/app/(panel)/on-kayitlar/page"),
  "paket-sat": () => import("@/app/(panel)/paket-sat/page"),
  "paketler": () => import("@/app/(panel)/paketler/page"),
  "personel": () => import("@/app/(panel)/personel/page"),
  "raporlar": () => import("@/app/(panel)/raporlar/page"),
  "rezervasyonlar": () => import("@/app/(panel)/rezervasyonlar/page"),
  "satislar": () => import("@/app/(panel)/satislar/page"),
  "siralama": () => import("@/app/(panel)/siralama/page"),
  "stok": () => import("@/app/(panel)/stok/page"),
  "tahsilatlar": () => import("@/app/(panel)/tahsilatlar/page"),
  "urunler": () => import("@/app/(panel)/urunler/page"),
  "uyeler": () => import("@/app/(panel)/uyeler/page"),
  "uyeler/_id": () => import("@/app/(panel)/uyeler/[id]/page"),
  "uyeler/yeni": () => import("@/app/(panel)/uyeler/yeni/page"),
  "web": () => import("@/app/(panel)/web/page"),
  "web/duyurular": () => import("@/app/(panel)/web/duyurular/page"),
  "web/duyurular/_id": () => import("@/app/(panel)/web/duyurular/[id]/page"),
  "web/galeri": () => import("@/app/(panel)/web/galeri/page"),
  "web/paketler": () => import("@/app/(panel)/web/paketler/page"),
  "web/sss": () => import("@/app/(panel)/web/sss/page"),
};

export default async function OnizlemeSayfa({ params, searchParams }: { params: Promise<{ p?: string[] }>; searchParams: Promise<Record<string, string>> }) {
  if (process.env.PANEL_PREVIEW !== "1" || process.env.NODE_ENV === "production") notFound();
  const { p = [] } = await params;
  const key = p.join("/").replace(/\/x$/, "/_id");
  const load = PAGES[key];
  if (!load) return <ul className="p-8">{Object.keys(PAGES).map((k) => <li key={k}><a href={`/onizleme/sayfa/${k.replace("_id", "x")}`}>{k}</a></li>)}</ul>;
  const Page = (await load()).default;
  async function clock() { "use server"; }
  return (
    <Shell name="Emirhan Karadeniz" role="admin" onShift="08.24" clockAction={clock} occ={{ inside: 31, total: 72, pct: 43, odak: 24, meydan: 7, capOdak: 48, capMeydan: 24 }}>
      {await Page({ params: Promise.resolve({ id: "x" }), searchParams })}
    </Shell>
  );
}
