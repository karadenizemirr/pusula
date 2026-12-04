import { ScrollText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { currentStaff } from "@/lib/auth";
import { Card, Empty, PageHeader, Segmented, inputCls, td, th } from "@/components/ui";
import { addDays, date, time, todayISO } from "@/lib/format";
import { dayStart } from "@/lib/ops";

export const dynamic = "force-dynamic";
const TBL: Record<string, string> = { members: "Üye", memberships: "Paket satışı", sales: "Adisyon", payment_plans: "Taksit", freezes: "Dondurma", cash_shifts: "Kasa", settings: "Ayar", products: "Ürün", packages: "Paket", expenses: "Gider", staff: "Personel", leads: "Ön kayıt", lockers: "Dolap", suppliers: "Tedarikçi", staff_shifts: "Vardiya" };
const ACT: Record<string, [string, string]> = { insert: ["Ekledi", "bg-ok-tint text-ok"], update: ["Değiştirdi", "bg-brand-tint text-brand-dark"], delete: ["Sildi", "bg-bad-tint text-bad"] };
const FIELD: Record<string, string> = { status: "durum", total: "tutar", price: "fiyat", member_price: "üye fiyatı", stock: "stok", ends_on: "bitiş", starts_on: "başlangıç", full_name: "ad", phone: "telefon", paid_at: "ödeme", refund_amount: "iade tutarı", discount_pct: "indirim", on_sale: "satışta", value: "değer", role: "rol", active: "aktif", freeze_days_left: "dondurma hakkı", membership_id: "üyelik", qr_secret: "QR", closed_at: "kapanış", counted_cash: "sayılan nakit", void_reason: "iptal nedeni", amount: "tutar", note: "not", min_stock: "kritik stok", cost: "maliyet" };
const fmt = (v: unknown) => v == null ? "—" : typeof v === "object" ? JSON.stringify(v).slice(0, 60) : String(v).length > 40 ? String(v).slice(0, 40) + "…" : String(v);

export default async function IslemGecmisi({ searchParams }: { searchParams: Promise<{ t?: string; kim?: string; gun?: string }> }) {
  const { t = "", kim = "", gun = "7" } = await searchParams;
  const me = await currentStaff();
  if (me?.role !== "admin") return (<><PageHeader title="İşlem geçmişi" /><Empty icon={ScrollText} title="Bu bölüm yöneticiye açık" /></>);
  const supabase = await createClient();
  let q = supabase.from("audit_log").select("id, at, actor_name, tbl, row_id, action, changes").gte("at", dayStart(addDays(todayISO(), -(Number(gun) - 1)))).order("at", { ascending: false }).limit(400);
  if (t) q = q.eq("tbl", t);
  if (kim) q = q.eq("actor_name", kim);
  const [{ data: rows }, { data: staff }] = await Promise.all([q, supabase.rpc("list_staff")]);
  const href = (o: Record<string, string>) => "/islem-gecmisi?" + new URLSearchParams({ t, kim, gun, ...o }).toString();
  const summary = (r: { action: string; tbl: string; changes: Record<string, unknown> | null }) => {
    const c = r.changes ?? {};
    if (r.action === "update") return Object.entries(c).filter(([k]) => k !== "id").map(([k, v]) => { const [a, b] = v as [unknown, unknown]; return `${FIELD[k] ?? k}: ${fmt(a)} → ${fmt(b)}`; }).join(" · ");
    const pick = ["full_name", "name", "description", "total", "amount", "price", "status", "key", "title"].filter((k) => c[k] != null).slice(0, 3);
    return pick.map((k) => `${FIELD[k] ?? k}: ${fmt(c[k])}`).join(" · ");
  };
  return (
    <>
      <PageHeader title="İşlem geçmişi" sub="Kim, neyi, ne zaman değiştirdi · son 400 kayıt" actions={<Segmented active={gun} items={[["1", "Bugün"], ["7", "7 gün"], ["30", "30 gün"]].map(([k, l]) => ({ key: k, label: l, href: href({ gun: k }) }))} />} />
      <form className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="gun" value={gun} />
        <select name="t" defaultValue={t} aria-label="Kayıt türü" className={inputCls + " w-48"}><option value="">Tüm kayıtlar</option>{Object.entries(TBL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select name="kim" defaultValue={kim} aria-label="Personel" className={inputCls + " w-48"}><option value="">Tüm personel</option>{((staff ?? []) as { full_name: string }[]).map((s) => <option key={s.full_name}>{s.full_name}</option>)}</select>
        <button className="min-h-10 rounded-xl border border-line bg-white px-4 text-[13.5px] font-semibold shadow-card hover:bg-soft">Filtrele</button>
      </form>
      <Card pad={false}>
        {rows?.length ? <div className="overflow-x-auto"><table className="w-full">
          <thead><tr className="group">{["ZAMAN", "PERSONEL", "İŞLEM", "KAYIT", "AYRINTI"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => { const [l, c] = ACT[r.action] ?? [r.action, ""]; return (
            <tr className="group" key={r.id}>
              <td className={td + " tnum whitespace-nowrap"}>{date(r.at, { day: "numeric", month: "short" })} {time(r.at)}</td>
              <td className={td + " whitespace-nowrap"}>{r.actor_name ?? <span className="text-subtle">Sistem</span>}</td>
              <td className={td}><span className={`rounded-md px-2 py-0.5 text-[12px] font-semibold ${c}`}>{l}</span></td>
              <td className={td + " whitespace-nowrap font-semibold"}>{TBL[r.tbl] ?? r.tbl}</td>
              <td className={td + " max-w-[560px] text-[13px] text-muted"}><span className="line-clamp-2">{summary(r as never)}</span></td>
            </tr>); })}</tbody>
        </table></div> : <Empty icon={ScrollText} title="Kayıt yok">Satış, iade, fiyat değişikliği, ayar ve personel işlemleri burada izlenir.</Empty>}
      </Card>
      <p className="text-[12.5px] text-subtle">Giriş-çıkış okutmaları kalabalık olmaması için kaydedilmez; onları Giriş-çıkış ve üye sayfalarında görebilirsiniz. QR kodlar güvenlik için kayda yazılmaz.</p>
    </>
  );
}
