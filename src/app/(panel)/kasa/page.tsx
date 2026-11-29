import { getOccupancy, recentVisits } from "@/lib/data";
import { Bar, Card, CardTitle, LinkButton, PageHeader } from "@/components/ui";
import { VisitList } from "@/components/visit-list";
import { KasaClient } from "./kasa-client";

export const dynamic = "force-dynamic";

export default async function Kasa() {
  const [occ, visits] = await Promise.all([getOccupancy(), recentVisits(10)]);
  return (
    <>
      <PageHeader title="Kasa" sub="Giriş-çıkış ve hızlı satış" actions={<LinkButton href="/paket-sat" variant="primary">Paket sat</LinkButton>} />
      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        <KasaClient />
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle>Doluluk</CardTitle>
            <div className="flex justify-between text-[14.5px]"><span>Odak Salonu</span><b>{occ.odak} / {occ.capacity.odak}</b></div>
            <Bar pct={(occ.odak / occ.capacity.odak) * 100} />
            <div className="flex justify-between text-[14.5px]"><span>Meydan</span><b>{occ.meydan} / {occ.capacity.meydan}</b></div>
            <Bar pct={(occ.meydan / occ.capacity.meydan) * 100} light />
            <p className="text-[13.5px] text-muted">Doluluk %90&apos;ı geçince tek giriş satışı otomatik durur.</p>
          </Card>
          <Card><CardTitle>Son okutmalar</CardTitle><VisitList visits={visits} /></Card>
        </div>
      </div>
    </>
  );
}
