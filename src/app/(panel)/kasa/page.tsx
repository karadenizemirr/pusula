import { getOccupancy, recentVisits } from "@/lib/data";
import { Gauge as _G } from "@/components/charts";
import { Activity, DoorOpen, Wallet } from "lucide-react";
import { Bar, Card, CardTitle, LinkButton, PageHeader } from "@/components/ui";
import { VisitList } from "@/components/visit-list";
import { KasaClient } from "./kasa-client";

export const dynamic = "force-dynamic";

export default async function Kasa() {
  const [occ, visits] = await Promise.all([getOccupancy(), recentVisits(10)]);
  return (
    <>
      <PageHeader title="Giriş-çıkış" sub="QR okutma, tek giriş bileti" actions={<><LinkButton href="/adisyon" icon={Wallet}>Adisyon</LinkButton><LinkButton href="/paket-sat" variant="primary" icon={Wallet}>Paket sat</LinkButton></>} />
      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        <KasaClient />
        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle icon={Activity} right={<_G pct={occ.pct} size={64} />}>Doluluk</CardTitle>
            <div className="flex justify-between text-[13.5px]"><span>Odak Salonu</span><b>{occ.odak} / {occ.capacity.odak}</b></div>
            <Bar pct={(occ.odak / occ.capacity.odak) * 100} />
            <div className="flex justify-between text-[13.5px]"><span>Meydan</span><b>{occ.meydan} / {occ.capacity.meydan}</b></div>
            <Bar pct={(occ.meydan / occ.capacity.meydan) * 100} light />
            <p className="text-[12.5px] text-subtle">Doluluk %90&apos;ı geçince tek giriş satışı otomatik durur.</p>
          </Card>
          <Card><CardTitle icon={DoorOpen}>Son okutmalar</CardTitle><VisitList visits={visits} /></Card>
        </div>
      </div>
    </>
  );
}
