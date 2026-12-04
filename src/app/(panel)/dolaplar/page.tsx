import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { date, todayISO } from "@/lib/format";
import { AssignForm } from "./assign-form";
import { releaseLocker, renewLocker } from "./actions";
import { LockerManage } from "./manage";
import { isAdmin } from "@/lib/auth";
import { MemberLink } from "@/components/quick";

export const dynamic = "force-dynamic";
type L = { code: string; membership_id: string | null; memberships: { ends_on: string; member_id: string; members: { full_name: string } | null } | null };

export default async function Dolaplar() {
  const supabase = await createClient();
  const today = todayISO();
  const [{ data }, { data: members }] = await Promise.all([
    supabase.from("lockers").select("code, membership_id, memberships(ends_on, member_id, members!memberships_member_id_fkey(full_name))").order("code"),
    supabase.from("member_overview").select("id, full_name, member_no").in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]).order("full_name"),
  ]);
  const admin = await isAdmin();
  const lockers = (data ?? []) as unknown as L[];
  const state = (l: L) => (!l.memberships ? "free" : l.memberships.ends_on < today ? "expired" : "taken");
  const free = lockers.filter((l) => state(l) === "free").map((l) => l.code);
  const expired = lockers.filter((l) => state(l) === "expired");

  return (
    <>
      <PageHeader title="Dolaplar" sub={`${lockers.length} dolap · ${free.length} boş · ${expired.length} süresi dolmuş`} />
      <Card>
        <CardTitle right={<span className="flex gap-3 text-[13px] text-muted"><span className="flex items-center gap-1.5"><i className="size-3 rounded bg-soft" />Boş</span><span className="flex items-center gap-1.5"><i className="size-3 rounded bg-brand" />Dolu</span><span className="flex items-center gap-1.5"><i className="size-3 rounded bg-accent" />Süresi doldu</span></span>}>Dolap haritası</CardTitle>
        <div className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(112px,1fr))]">
          {lockers.map((l) => {
            const s = state(l);
            return (
              <div key={l.code} className={`flex min-h-[74px] flex-col justify-between rounded-xl p-2.5 text-[13px] ${s === "free" ? "bg-soft" : s === "taken" ? "bg-brand text-white" : "bg-accent text-night"}`}>
                <b>{l.code}</b>
                {l.memberships ? (
                  <span><MemberLink id={l.memberships.member_id} className="font-semibold underline-offset-2 hover:underline">{l.memberships.members?.full_name}</MemberLink><br />{date(l.memberships.ends_on, { day: "numeric", month: "short" })}</span>
                ) : <span className="text-muted">Boş</span>}
              </div>
            );
          })}
        </div>
      </Card>
      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        <AssignForm free={free} members={members ?? []} />
        <Card>
          <CardTitle>Süresi dolanlar</CardTitle>
          {!expired.length && <p className="text-sm text-muted">Süresi dolmuş dolap yok.</p>}
          {expired.map((l) => (
            <div key={l.code} className="flex flex-wrap items-center justify-between gap-3 border-b border-soft py-2.5 last:border-0">
              <span><b>{l.code}</b> · {l.memberships?.members?.full_name} · {date(l.memberships?.ends_on)}</span>
              <div className="flex gap-2">
                <form action={renewLocker} className="flex gap-2"><input type="hidden" name="code" value={l.code} />
                  <input name="pos" aria-label="POS fiş no" placeholder="Fiş no" className="w-24 rounded-lg border border-line px-2 text-[13px]" />
                  <button className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold shadow-card hover:bg-soft">30 gün uzat</button></form>
                <form action={releaseLocker}><input type="hidden" name="code" value={l.code} /><button className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px] font-semibold shadow-card hover:bg-soft">Boşalt</button></form>
              </div>
            </div>
          ))}
        </Card>
      </div>
      {admin && <LockerManage free={free} />}
    </>
  );
}
