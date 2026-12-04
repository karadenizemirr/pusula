import { Monitor, Trophy } from "lucide-react";
import { Card, CardTitle, Empty, LinkButton, PageHeader, Segmented, td, th } from "@/components/ui";
import { hm, leaders, PERIODS } from "@/lib/leader";
import { MemberLink } from "@/components/quick";

export const dynamic = "force-dynamic";
const MEDAL = ["bg-accent text-night", "bg-[#D9DCE5] text-night", "bg-[#E8C9A6] text-night"];

export default async function Siralama({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  const { d = "hafta" } = await searchParams;
  const list = await leaders(d, 50);
  const total = list.reduce((a, l) => a + l.minutes, 0);
  return (
    <>
      <PageHeader title="Bugün kaç saat?" sub="Çalışma süresi sıralaması · yalnızca sıralamada görünmeye izin veren üyeler" actions={<><Segmented active={d} items={PERIODS.map((p) => ({ key: p.k, label: p.l, href: `/siralama?d=${p.k}` }))} /><LinkButton href="/ekran" icon={Monitor} variant="dark">Salon ekranı</LinkButton></>} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card pad={false}>
          {list.length ? <table className="w-full">
            <thead><tr className="group">{["SIRA", "ÜYE", "SINAV", "GİRİŞ", "SÜRE"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{list.map((l, i) => (
              <tr className="group" key={l.member_id}>
                <td className={td}><span className={`tnum flex size-8 items-center justify-center rounded-full text-[13px] font-bold ${MEDAL[i] ?? "bg-soft text-muted"}`}>{l.rank}</span></td>
                <td className={td + " font-semibold"}><MemberLink id={l.member_id} className="hover:text-brand">{l.display_name}</MemberLink></td>
                <td className={td + " text-muted"}>{l.exam ?? "—"}</td>
                <td className={td + " tnum"}>{l.visits}</td>
                <td className={td + " tnum font-semibold"}>{hm(l.minutes)}</td>
              </tr>))}</tbody>
          </table> : <Empty icon={Trophy} title="Bu dönemde sıralama yok">Üye kaydında &quot;sıralamada görünebilir&quot; izni olanlar, girişte ve çıkışta QR okuttukça burada yer alır.</Empty>}
        </Card>
        <Card>
          <CardTitle icon={Trophy}>Özet</CardTitle>
          <div className="flex justify-between text-[14px]"><span className="text-muted">Toplam çalışma</span><b className="tnum">{hm(total)}</b></div>
          <div className="flex justify-between text-[14px]"><span className="text-muted">Kişi başı</span><b className="tnum">{list.length ? hm(total / list.length) : "—"}</b></div>
          <p className="text-[12.5px] text-subtle">Salon ekranı tam ekran açılır ve dakikada bir yenilenir. Ekranda yalnızca ad ve soyadın baş harfi görünür.</p>
        </Card>
      </div>
    </>
  );
}
