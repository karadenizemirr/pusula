import { createClient } from "@/lib/supabase/server";
import { PageHeader, Segmented } from "@/components/ui";
import { addDays, date, tl, todayISO } from "@/lib/format";
import { Composer, type Recipient } from "./composer";

export const dynamic = "force-dynamic";
const SEG = [
  { k: "ending", l: "Üyeliği bitecekler" },
  { k: "expired", l: "Yenilemeyenler" },
  { k: "inactive", l: "Gelmeyenler" },
  { k: "overdue", l: "Gecikmiş taksit" },
  { k: "leads", l: "Yeni ön kayıtlar" },
  { k: "active", l: "Tüm aktif üyeler" },
];

export default async function Mesajlar({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s = "ending" } = await searchParams;
  const supabase = await createClient();
  const today = todayISO();
  const ago = (iso: string) => { const d = Math.round((Date.now() - new Date(iso).getTime()) / 864e5); return d === 0 ? "bugün" : `${d} gün önce`; };
  const [{ data: templates }, { data: logs }] = await Promise.all([
    supabase.from("message_templates").select("id, name, segment, body").order("sort"),
    supabase.from("message_log").select("member_id, lead_id, sent_at").gte("sent_at", new Date(Date.now() - 30 * 864e5).toISOString()).order("sent_at", { ascending: false }),
  ]);
  const lastBy = new Map<string, string>(); for (const l of logs ?? []) { const k = l.member_id ?? l.lead_id; if (k && !lastBy.has(k)) lastBy.set(k, l.sent_at); }
  let rec: Recipient[] = [];
  const pick = (guardian: string | null, phone: string) => guardian || phone;

  if (s === "ending" || s === "active" || s === "inactive") {
    let q = supabase.from("member_overview").select("id, full_name, phone, guardian_phone, birth_year, package_name, ends_on, days_left, last_visit_at");
    q = s === "ending" ? q.eq("display_status", "Bitiyor").order("ends_on") : q.in("display_status", ["Aktif", "Bitiyor"]).order("full_name");
    const { data } = await q.limit(2000);
    let list = data ?? [];
    if (s === "inactive") list = list.filter((m) => !m.last_visit_at || m.last_visit_at < new Date(Date.now() - 7 * 864e5).toISOString());
    rec = list.map((m) => {
      const son = m.last_visit_at ? String(Math.round((Date.now() - new Date(m.last_visit_at).getTime()) / 864e5)) : "uzun süre";
      const minor = m.birth_year && new Date().getFullYear() - m.birth_year < 18;
      return { key: m.id, member_id: m.id, name: m.full_name, phone: minor ? pick(m.guardian_phone, m.phone) : m.phone, last: lastBy.has(m.id) ? ago(lastBy.get(m.id)!) : null,
        vars: { paket: m.package_name ?? "", bitis: date(m.ends_on, { day: "numeric", month: "long" }), gun: String(m.days_left ?? ""), son },
        detail: s === "inactive" ? `Son giriş: ${m.last_visit_at ? date(m.last_visit_at, { day: "numeric", month: "short" }) : "hiç"}` : `${m.package_name} · bitiş ${date(m.ends_on, { day: "numeric", month: "short" })}${minor ? " · veliye gider" : ""}` };
    });
  } else if (s === "expired") {
    const { data } = await supabase.from("memberships").select("member_id, ends_on, packages!inner(name, kind), members!memberships_member_id_fkey(full_name, phone, guardian_phone)").in("packages.kind", ["membership", "combo"]).gte("ends_on", addDays(today, -30)).lt("ends_on", today).neq("status", "refunded").order("ends_on", { ascending: false });
    const { data: cur } = await supabase.from("member_overview").select("id").in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]);
    const activeIds = new Set((cur ?? []).map((c) => c.id)); const seen = new Set<string>();
    rec = (data ?? []).filter((x) => x.member_id && !activeIds.has(x.member_id) && !seen.has(x.member_id) && seen.add(x.member_id)).map((x) => {
      const m = x.members as unknown as { full_name: string; phone: string; guardian_phone: string | null };
      return { key: x.member_id!, member_id: x.member_id, name: m.full_name, phone: m.phone, last: lastBy.has(x.member_id!) ? ago(lastBy.get(x.member_id!)!) : null,
        vars: { paket: (x.packages as unknown as { name: string }).name, bitis: date(x.ends_on, { day: "numeric", month: "long" }) }, detail: `${(x.packages as unknown as { name: string }).name} · ${date(x.ends_on, { day: "numeric", month: "short" })} bitti` };
    });
  } else if (s === "overdue") {
    const { data } = await supabase.from("payment_plans").select("id, seq, amount, due_on, memberships(member_id, packages(name), members!memberships_member_id_fkey(full_name, phone, guardian_phone))").is("paid_at", null).lt("due_on", today).order("due_on");
    rec = (data ?? []).map((p) => {
      const ms = p.memberships as unknown as { member_id: string; packages: { name: string }; members: { full_name: string; phone: string; guardian_phone: string | null } };
      return { key: p.id, member_id: ms.member_id, name: ms.members.full_name, phone: pick(ms.members.guardian_phone, ms.members.phone), last: lastBy.has(ms.member_id) ? ago(lastBy.get(ms.member_id)!) : null,
        vars: { paket: ms.packages.name, tutar: tl(p.amount), bitis: date(p.due_on, { day: "numeric", month: "long" }) }, detail: `${p.seq}. taksit · ${tl(p.amount)} · vade ${date(p.due_on, { day: "numeric", month: "short" })}` };
    });
  } else if (s === "leads") {
    const { data } = await supabase.from("leads").select("id, full_name, phone, interest, source, created_at").eq("status", "new").order("created_at");
    rec = (data ?? []).map((l) => ({ key: l.id, lead_id: l.id, name: l.full_name, phone: l.phone, last: lastBy.has(l.id) ? ago(lastBy.get(l.id)!) : null, vars: {}, detail: `${l.source} · ${date(l.created_at, { day: "numeric", month: "short" })}` }));
  }
  const tpls = templates ?? [];
  const def = tpls.find((t) => t.segment === s)?.id;
  return (
    <>
      <PageHeader title="Mesajlar" sub={`Hedef listelere kişiselleştirilmiş WhatsApp mesajı · ${rec.length} alıcı`} />
      <Segmented active={s} items={SEG.map((x) => ({ key: x.k, label: x.l, href: `/mesajlar?s=${x.k}` }))} />
      <Composer key={s} segment={s} recipients={rec} templates={tpls} initialTpl={def} />
    </>
  );
}
