import { ExternalLink, Eye, Inbox, MessageCircle, MousePointerClick, RefreshCw, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button, Card, CardTitle, Empty, PageHeader, Stat } from "@/components/ui";
import { SITE_URL } from "@/lib/site";
import { refreshSite } from "./actions";
import { SiteForm, type SiteVal } from "./forms";

export const dynamic = "force-dynamic";

export default async function WebAyarlar() {
  const supabase = await createClient();
  const { data: can } = await supabase.rpc("can_web");
  if (!can) return <><PageHeader title="Web sitesi" /><Card><Empty icon={ShieldAlert} title="Bu bölüm için yetkiniz yok">Yönetici, Personel › Yetkiler bölümünden &quot;Web sitesi içeriğini düzenleyebilir&quot; iznini açabilir.</Empty></Card></>;
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [{ data: site }, { data: ev }, { count: leads }] = await Promise.all([
    supabase.from("settings").select("value").eq("key", "site").maybeSingle(),
    supabase.from("web_events").select("kind, path, ref, created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(5000),
    supabase.from("leads").select("id", { count: "exact", head: true }).eq("source", "web").gte("created_at", since),
  ]);
  const rows = ev ?? [];
  const views = rows.filter((r) => r.kind === "view");
  const count = (k: string) => rows.filter((r) => r.kind === k).length;
  const top = (arr: (string | null)[]) => Object.entries(arr.reduce<Record<string, number>>((a, x) => { if (x) a[x] = (a[x] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5 + 3 * 3600e3).toISOString().slice(0, 10); return { d, n: views.filter((v) => new Date(new Date(v.created_at).getTime() + 3 * 3600e3).toISOString().slice(0, 10) === d).length }; });
  const max = Math.max(1, ...days.map((x) => x.n));
  const conv = views.length ? ((leads ?? 0) / views.length) * 100 : 0;
  const PAGE: Record<string, string> = { "/": "Ana sayfa", "/deneme-kulubu": "Deneme Kulübü", "/etkinlikler": "Etkinlikler", "/menu": "Menü", "/duyurular": "Duyurular", "/kvkk": "KVKK" };
  return (
    <>
      <PageHeader title="Web sitesi" sub="Sitedeki metinler, iletişim bilgileri, duyuru bandı ve ziyaret istatistikleri"
        actions={<><form action={refreshSite}><Button icon={RefreshCw}>Siteyi şimdi güncelle</Button></form><a href={SITE_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-night px-4 text-[14px] font-semibold text-white"><ExternalLink size={16} aria-hidden="true" />Siteyi aç</a></>} />
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        <Stat label="Ziyaret (30 gün)" value={views.length} icon={Eye} />
        <Stat label="Siteden ön kayıt" value={leads ?? 0} icon={Inbox} tone="ok" sub={`Dönüşüm %${conv.toFixed(1)}`} />
        <Stat label="WhatsApp tıklaması" value={count("whatsapp")} icon={MessageCircle} tone="violet" />
        <Stat label="Etkinlik kaydı" value={count("event_reg")} icon={MousePointerClick} tone="accent" />
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <SiteForm v={(site?.value ?? {}) as SiteVal} />
        <div className="flex flex-col gap-4 xl:sticky xl:top-20">
          <Card>
            <CardTitle sub="Son 14 gün">Günlük ziyaret</CardTitle>
            <div className="flex h-32 items-end gap-1.5" role="img" aria-label="Son 14 günün ziyaret grafiği">
              {days.map((x) => <div key={x.d} className="flex flex-1 flex-col items-center gap-1"><div className="w-full rounded-md bg-brand" style={{ height: `${Math.max(3, (x.n / max) * 100)}%`, opacity: x.n ? 1 : 0.2 }} title={`${x.d}: ${x.n}`} /><span className="text-[10px] text-subtle">{x.d.slice(8)}</span></div>)}
            </div>
          </Card>
          <Card>
            <CardTitle>En çok bakılan sayfalar</CardTitle>
            {top(views.map((v) => v.path)).map(([p, n]) => <div key={p} className="flex justify-between text-[14px]"><span className="truncate">{PAGE[p] ?? p}</span><b className="tnum">{n}</b></div>)}
            {!views.length && <p className="text-[13px] text-subtle">Henüz ziyaret yok.</p>}
          </Card>
          <Card>
            <CardTitle sub="Ziyaretçiler nereden geldi">Kaynaklar</CardTitle>
            {top(views.map((v) => v.ref)).map(([p, n]) => <div key={p} className="flex justify-between text-[14px]"><span className="truncate">{p.replace(/^www\./, "").replace("l.instagram.com", "instagram.com")}</span><b className="tnum">{n}</b></div>)}
            {!views.some((v) => v.ref) && <p className="text-[13px] text-subtle">Doğrudan ziyaretler sayılmaz; Instagram, Google gibi kaynaklar burada görünür.</p>}
          </Card>
          <p className="px-1 text-[12.5px] text-subtle">İstatistik çerez kullanmaz ve kişisel veri tutmaz; yalnızca sayfa ve kaynak site sayılır.</p>
        </div>
      </div>
    </>
  );
}
