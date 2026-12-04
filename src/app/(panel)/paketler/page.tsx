import { ArrowDown, ArrowUp, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { tl } from "@/lib/format";
import { PACKAGE_KINDS, SYSTEM_PACKAGES } from "@/lib/ops";
import { deletePackage, movePackage } from "./actions";
import { NewPackage, PackageForm, type Pkg } from "./forms";

export const dynamic = "force-dynamic";

export default async function Paketler() {
  const supabase = await createClient();
  const [{ data: pkgs }, { data: admin }, { data: used }] = await Promise.all([
    supabase.from("packages").select("id, code, name, kind, price, member_price, duration_days, freeze_days, discountable, max_installments, on_sale, sort").order("sort").order("created_at"),
    supabase.rpc("is_admin"),
    supabase.from("memberships").select("package_id"),
  ]);
  const usage = new Map<string, number>();
  used?.forEach((u) => usage.set(u.package_id, (usage.get(u.package_id) ?? 0) + 1));
  const iconBtn = "flex size-8 items-center justify-center rounded-lg border border-line bg-white text-muted hover:bg-soft disabled:opacity-30";
  return (
    <>
      <PageHeader title="Paketler ve fiyatlar" sub={admin ? "Paket ekleyin, düzenleyin, sıralayın. Fiyat değişikliği alınmış paketleri etkilemez." : "Paketleri yalnızca yönetici değiştirebilir."} />
      {admin && <Card><CardTitle sub="Kasada ve paket satışında hemen görünür; sitede göstermek için Web sitesi › Fiyat ve menü">Yeni paket</CardTitle><NewPackage /></Card>}
      <Card pad={false}>
        {pkgs?.map((p, i) => {
          const sys = SYSTEM_PACKAGES.includes(p.code);
          const n = usage.get(p.id) ?? 0;
          return (
            <details key={p.id} className="group border-b border-soft last:border-0">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-5 gap-y-1 px-5 py-3.5 hover:bg-[#FAFAF8]">
                <span className="flex min-w-[220px] flex-1 flex-col">
                  <span className="flex items-center gap-2 text-[15px] font-semibold">{p.name}{sys && <Lock size={13} className="text-subtle" aria-label="Sistem paketi" />}{!p.on_sale && <span className="rounded-full bg-soft px-2 py-0.5 text-[11.5px] font-semibold text-muted">Satışta değil</span>}</span>
                  <span className="text-[12.5px] text-subtle">{PACKAGE_KINDS[p.kind] ?? p.kind} · {p.duration_days ? `${p.duration_days} gün` : "süresiz"}{p.freeze_days ? ` · ${p.freeze_days} gün dondurma` : ""}{p.max_installments > 1 ? ` · ${p.max_installments} taksit` : ""}{!p.discountable ? " · indirimsiz" : ""}{n ? ` · ${n} satış` : ""}</span>
                </span>
                <span className="tnum text-[15px] font-semibold">{tl(p.price)}{p.member_price != null && <span className="ml-1.5 text-[12.5px] font-normal text-muted">üyeye {tl(p.member_price)}</span>}</span>
                {admin && (
                  <span className="flex gap-1.5">
                    <form action={movePackage}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="dir" value="-1" /><button className={iconBtn} disabled={i === 0} aria-label="Yukarı taşı"><ArrowUp size={15} /></button></form>
                    <form action={movePackage}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="dir" value="1" /><button className={iconBtn} disabled={i === (pkgs?.length ?? 0) - 1} aria-label="Aşağı taşı"><ArrowDown size={15} /></button></form>
                  </span>
                )}
                <span className="text-[13px] font-semibold text-brand group-open:hidden">{admin ? "Düzenle" : "Ayrıntı"}</span>
              </summary>
              {admin && (
                <div className="flex flex-col gap-4 border-t border-soft bg-[#FAFAF8] px-5 py-5">
                  <PackageForm p={{ ...p, price: Number(p.price), member_price: p.member_price == null ? null : Number(p.member_price) } as Pkg} />
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-[13px] text-muted">
                    <span>Kod: <code>{p.code}</code>{sys ? " · sistem paketi (kasa ve dolap/oda ekranları kullanır), silinemez" : n ? ` · ${n} satışta kullanıldığı için silinmez, satıştan kaldırılır` : ""}</span>
                    {!sys && <form action={deletePackage}><input type="hidden" name="id" value={p.id} /><ConfirmButton small message={n ? `“${p.name}” ${n} satışta kullanıldı. Silinmeyecek; satıştan ve siteden kaldırılacak. Devam edilsin mi?` : `“${p.name}” kalıcı olarak silinsin mi?`}>{n ? "Satıştan kaldır" : "Paketi sil"}</ConfirmButton></form>}
                  </div>
                </div>
              )}
            </details>
          );
        })}
      </Card>
      <Card><CardTitle>İndirim kuralları</CardTitle><p className="text-[14.5px] leading-7">İndirim kodlarını ve oranlarını Ayarlar sayfasından yönetin. İndirimler birleşmez; &quot;İndirim uygulanabilir&quot; kapalı paketlere indirim yapılmaz.</p></Card>
    </>
  );
}
