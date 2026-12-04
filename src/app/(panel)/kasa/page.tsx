import { getOccupancy, insideNow, recentVisits } from "@/lib/data";
import { Gauge } from "@/components/charts";
import { DoorOpen, Users, Wallet } from "lucide-react";
import { Bar, Card, CardTitle, LinkButton, PageHeader } from "@/components/ui";
import { VisitList } from "@/components/visit-list";
import { QuickTrigger } from "@/components/quick";
import { KasaClient } from "./kasa-client";
import { InsideList } from "./inside";

export const dynamic = "force-dynamic";

export default async function Kasa() {
  const [occ, visits, inside] = await Promise.all([getOccupancy(), recentVisits(10), insideNow()]);
  return (
    <>
      <PageHeader title="Giriş-çıkış" sub="QR okut, içeridekileri yönet, tek giriş sat" actions={<><LinkButton href="/adisyon" icon={Wallet}>Adisyon</LinkButton><QuickTrigger kind="sell" variant="primary" icon="wallet">Paket sat</QuickTrigger></>} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <KasaClient />
        <div className="flex flex-col gap-4">
          <Card className="flex-row items-center gap-5">
            <Gauge pct={occ.pct} size={72} label={`Doluluk yüzde ${occ.pct}`} />
            <div className="flex flex-1 flex-col gap-2">
              <div className="flex justify-between text-[13.5px]"><span>Odak Salonu</span><b className="tnum">{occ.odak} / {occ.capacity.odak}</b></div>
              <Bar pct={(occ.odak / occ.capacity.odak) * 100} />
              <div className="flex justify-between text-[13.5px]"><span>Meydan</span><b className="tnum">{occ.meydan} / {occ.capacity.meydan}</b></div>
              <Bar pct={(occ.meydan / Math.max(1, occ.capacity.meydan)) * 100} light />
            </div>
          </Card>
          <Card><CardTitle icon={Users} sub="Ada dokun: üye kartı açılır">Şu an içeride · {inside.length}</CardTitle><InsideList rows={inside} /></Card>
          <Card><CardTitle icon={DoorOpen}>Son hareketler</CardTitle><VisitList visits={visits} /></Card>
        </div>
      </div>
    </>
  );
}
