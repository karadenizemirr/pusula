import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Shell } from "@/components/sidebar";
import { getOccupancy } from "@/lib/data";
import { clockToggle } from "./personel/actions";
import { time } from "@/lib/format";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: staff } = await supabase.from("staff").select("full_name, role, active").eq("id", user.id).maybeSingle();
  if (!staff || !staff.active || staff.role === "proctor") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper p-6">
        <div className="max-w-md rounded-2xl border border-line bg-white p-8 shadow-card">
          <h1 className="text-xl font-semibold">Yetki bekleniyor</h1>
          <p className="mt-2 text-[14px] text-muted">Bu hesap ({user.email}) panel için yetkilendirilmemiş. Yöneticinin seni Ayarlar › Personel bölümünden eklemesi gerekiyor.</p>
          <form action="/auth/cikis" method="post" className="mt-5"><button className="text-[14px] font-semibold text-brand">Çıkış yap</button></form>
        </div>
      </main>
    );
  }
  const [occ, { data: shift }] = await Promise.all([getOccupancy(), supabase.from("staff_attendance").select("clock_in").eq("staff_id", user.id).is("clock_out", null).maybeSingle()]);
  return (
    <Shell name={staff.full_name} role={staff.role} onShift={shift ? time(shift.clock_in) : null} clockAction={clockToggle} occ={{ inside: occ.inside, total: occ.total, pct: occ.pct, odak: occ.odak, meydan: occ.meydan, capOdak: occ.capacity.odak, capMeydan: occ.capacity.meydan }}>
      {children}
    </Shell>
  );
}
