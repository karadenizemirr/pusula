import { capOf } from "@/lib/ops";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { date } from "@/lib/format";
import { currentStaff } from "@/lib/auth";
import { AddStaffForm, CapacityForm, RulesForm } from "./forms";
import { updateStaff } from "./actions";

export const dynamic = "force-dynamic";
const ROLE: Record<string, string> = { admin: "Yönetici", staff: "Personel", proctor: "Gözetmen" };

export default async function Ayarlar() {
  const supabase = await createClient();
  const me = await currentStaff();
  const admin = me?.role === "admin";
  const [{ data: settings }, staffRes, active] = await Promise.all([
    supabase.from("settings").select("key, value"),
    admin ? supabase.rpc("list_staff") : Promise.resolve({ data: null }),
    supabase.from("member_overview").select("id", { count: "exact", head: true }).in("display_status", ["Aktif", "Bitiyor", "Donduruldu"]),
  ]);
  const val = (k: string) => settings?.find((s) => s.key === k)?.value;
  const cap = (settings?.find((s) => s.key === "capacity")?.value as { odak: number; meydan: number }) ?? { odak: 48, meydan: 24 };
  const stop = Number(settings?.find((s) => s.key === "single_entry_stop_pct")?.value ?? 90);
  const staff = (staffRes.data ?? []) as { id: string; full_name: string; role: string; active: boolean; email: string; created_at: string }[];

  return (
    <>
      <PageHeader title="Ayarlar" sub={admin ? "Değişiklikler hemen geçerli olur." : "Ayarları yalnızca yönetici değiştirebilir."} />
      <CapacityForm odak={cap.odak} meydan={cap.meydan} stop={stop} disabled={!admin} />
      <RulesForm cap={capOf(val("member_cap"))} active={active.count ?? 0} referral={Number(val("referral_bonus_days") ?? 7)} discounts={(val("discounts") as { code: string; label: string; pct: number }[]) ?? []} disabled={!admin} />
      {admin && (
        <Card>
          <CardTitle>Personel</CardTitle>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14.5px]">
              <thead><tr className="text-[12px] text-subtle">{["AD", "E-POSTA", "ROL", "AKTİF", "EKLENME", ""].map((h) => <th key={h} className="whitespace-nowrap border-b border-line px-2 py-2.5">{h}</th>)}</tr></thead>
              <tbody>{staff.map((s) => (
                <tr key={s.id}>
                  <td className="border-b border-soft px-2 py-2 font-semibold">{s.full_name}{s.id === me?.id ? " (sen)" : ""}</td>
                  <td className="border-b border-soft px-2 py-2">{s.email}</td>
                  <td className="border-b border-soft px-2 py-2">
                    <select form={`s-${s.id}`} name="role" defaultValue={s.role} aria-label={`${s.full_name} rolü`} className="rounded-lg border border-line px-2 py-1.5">{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  </td>
                  <td className="border-b border-soft px-2 py-2"><input form={`s-${s.id}`} type="checkbox" name="active" defaultChecked={s.active} aria-label={`${s.full_name} aktif`} className="size-5 accent-brand" /></td>
                  <td className="border-b border-soft px-2 py-2">{date(s.created_at)}</td>
                  <td className="border-b border-soft px-2 py-2 text-right"><form id={`s-${s.id}`} action={updateStaff}><input type="hidden" name="id" value={s.id} /><button className="rounded-lg border border-line bg-white px-3 py-1.5 text-[13px] font-semibold shadow-card hover:bg-soft">Kaydet</button></form></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <AddStaffForm />
        </Card>
      )}
      <Card>
        <CardTitle>Sistem</CardTitle>
        <p className="text-[14.5px] leading-7">Açık kalan girişler her gece 00.30&apos;da otomatik kapatılır. Gözetmen rolü panele giremez; deneme günü yoklaması sonraki sürümde.</p>
      </Card>
    </>
  );
}
