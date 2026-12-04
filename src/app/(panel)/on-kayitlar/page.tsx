import { Inbox, MessageCircle, UserPlus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Alert, Avatar, Card, CardTitle, Empty, PageHeader, Segmented, Stat, td, th } from "@/components/ui";
import { capOf, LEAD, waLink } from "@/lib/ops";
import { date, initials, maskPhone } from "@/lib/format";
import { convertLead, deleteLead, setLeadStatus } from "./actions";
import { ConfirmButton } from "@/components/confirm-button";
import { isAdmin } from "@/lib/auth";
import { LeadForm } from "./form";
import { MemberLink } from "@/components/quick";

export const dynamic = "force-dynamic";
const INTEREST: Record<string, string> = { tek_giris: "Tek giriş", aylik: "Aylık", yillik: "Yıllık", deneme: "Deneme kulübü" };
const TONE: Record<string, string> = { new: "bg-brand-tint text-brand-dark", contacted: "bg-warn-tint text-warn", waitlist: "bg-violet-tint text-violet", converted: "bg-ok-tint text-ok", lost: "bg-soft text-muted" };

export default async function OnKayitlar({ searchParams }: { searchParams: Promise<{ d?: string; hata?: string }> }) {
  const { d = "acik", hata } = await searchParams;
  const supabase = await createClient();
  const [{ data: all }, { data: cap }, active, admin] = await Promise.all([
    supabase.from("leads").select("id, full_name, phone, exam, interest, guardian_phone, source, status, note, member_id, created_at, contacted_at").order("created_at", { ascending: false }).limit(1000),
    supabase.from("settings").select("value").eq("key", "member_cap").maybeSingle(),
    supabase.from("member_overview").select("id", { count: "exact", head: true }).in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]),
    isAdmin(),
  ]);
  const leads = all ?? [];
  const by = (s: string) => leads.filter((l) => l.status === s);
  const list = d === "acik" ? leads.filter((l) => ["new", "contacted"].includes(l.status)) : d === "hepsi" ? leads : by(d);
  const waitlist = by("waitlist").sort((a, b) => a.created_at.localeCompare(b.created_at));
  const conv = leads.length ? Math.round((by("converted").length / leads.length) * 100) : 0;
  const capN = capOf(cap?.value);
  const msg = (n: string) => `Merhaba ${n.split(" ")[0]}, Pusula Kütüphane & Kafe'ye ön kaydın için teşekkürler! Paketler ve açılış hakkında bilgi vermek istiyoruz. Uygun olduğun bir saat yazabilir misin?`;

  return (
    <>
      <PageHeader title="Ön kayıtlar" sub="Web sitesi, telefon ve kasadan gelen adaylar; bekleme listesi" />
      {hata && <Alert tone="error">{hata}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Yeni (aranmadı)" value={by("new").length} icon={Inbox} />
        <Stat label="Bekleme listesi" value={waitlist.length} icon={Inbox} tone="violet" sub={capN ? `Üye tavanı ${active.count ?? 0} / ${capN}` : "Üye tavanı tanımlı değil"} />
        <Stat label="Üyeye dönüşen" value={by("converted").length} icon={UserPlus} tone="ok" sub={`Dönüşüm %${conv}`} />
        <Stat label="Toplam ön kayıt" value={leads.length} icon={Inbox} tone="accent" />
      </div>
      <Segmented active={d} items={[
        { key: "acik", label: "Takipte", href: "/on-kayitlar", count: by("new").length + by("contacted").length },
        { key: "waitlist", label: "Bekleme listesi", href: "/on-kayitlar?d=waitlist", count: waitlist.length },
        { key: "converted", label: "Üye oldu", href: "/on-kayitlar?d=converted", count: by("converted").length },
        { key: "lost", label: "Vazgeçti", href: "/on-kayitlar?d=lost", count: by("lost").length },
        { key: "hepsi", label: "Tümü", href: "/on-kayitlar?d=hepsi", count: leads.length },
      ]} />
      <Card pad={false}>
        {list.length ? <div className="overflow-x-auto"><table className="w-full">
          <thead><tr className="group">{[d === "waitlist" ? "SIRA" : "", "ADAY", "SINAV", "İLGİ", "KAYNAK", "TARİH", "DURUM", ""].map((h, i) => <th key={i} className={th}>{h}</th>)}</tr></thead>
          <tbody>{(d === "waitlist" ? waitlist : list).map((l, i) => (
            <tr className="group" key={l.id}>
              <td className={td + " tnum w-10 font-semibold text-muted"}>{d === "waitlist" ? i + 1 : <Avatar text={initials(l.full_name)} size={32} tone="violet" />}</td>
              <td className={td}><div className="flex flex-col"><span className="font-semibold">{l.member_id ? <MemberLink id={l.member_id} className="hover:text-brand">{l.full_name}</MemberLink> : l.full_name}</span><span className="tnum text-[12px] text-subtle">{maskPhone(l.phone)}{l.guardian_phone ? " · veli var" : ""}</span></div></td>
              <td className={td}>{l.exam ?? "—"}</td>
              <td className={td}>{INTEREST[l.interest ?? ""] ?? l.interest ?? "—"}</td>
              <td className={td + " capitalize text-muted"}>{l.source}</td>
              <td className={td + " tnum whitespace-nowrap"}>{date(l.created_at, { day: "numeric", month: "short" })}{l.contacted_at && <span className="block text-[12px] text-subtle">arandı {date(l.contacted_at, { day: "numeric", month: "short" })}</span>}</td>
              <td className={td}><span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${TONE[l.status]}`}>{LEAD[l.status]}</span></td>
              <td className={td}>
                {l.status !== "converted" && (
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <a href={waLink(l.phone, msg(l.full_name))} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[12.5px] font-semibold hover:bg-soft"><MessageCircle size={14} aria-hidden="true" />Yaz</a>
                    <form action={setLeadStatus} className="flex items-center gap-1.5">
                      <input type="hidden" name="id" value={l.id} />
                      <select name="status" defaultValue={l.status} aria-label={`${l.full_name} durumu`} className="h-8 rounded-lg border border-line bg-white px-2 text-[12.5px]">
                        {["new", "contacted", "waitlist", "lost"].map((s) => <option key={s} value={s}>{LEAD[s]}</option>)}
                      </select>
                      <button className="h-8 rounded-lg border border-line px-2.5 text-[12.5px] font-semibold hover:bg-soft">Kaydet</button>
                    </form>
                    <form action={convertLead}><input type="hidden" name="id" value={l.id} /><button className="h-8 rounded-lg bg-brand px-3 text-[12.5px] font-semibold text-white hover:bg-brand-dark">Üye yap</button></form>
                    {admin && <form action={deleteLead}><input type="hidden" name="id" value={l.id} /><ConfirmButton small message={`${l.full_name} ön kaydı ve mesaj geçmişi kalıcı olarak silinsin mi? (KVKK silme talebi için)`}>Sil</ConfirmButton></form>}
                  </div>
                )}
                {l.status === "converted" && admin && <div className="flex justify-end"><form action={deleteLead}><input type="hidden" name="id" value={l.id} /><ConfirmButton small message={`${l.full_name} ön kaydı silinsin mi? Üye kaydı etkilenmez.`}>Sil</ConfirmButton></form></div>}
              </td>
            </tr>
          ))}</tbody>
        </table></div> : <Empty icon={Inbox} title="Bu listede kimse yok">Web sitesindeki ön kayıt formu doğrudan buraya düşer.</Empty>}
      </Card>
      <Card><CardTitle icon={UserPlus} sub="Telefonla ya da yüz yüze gelen adaylar">Ön kayıt ekle</CardTitle><LeadForm /></Card>
    </>
  );
}
