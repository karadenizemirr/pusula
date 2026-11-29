import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/sidebar";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: staff } = await supabase.from("staff").select("full_name, role, active").eq("id", user.id).maybeSingle();
  if (!staff || !staff.active) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-md rounded-2xl border border-line bg-white p-8">
          <h1 className="font-display text-xl font-bold">Yetki bekleniyor</h1>
          <p className="mt-3 text-muted">Bu hesap ({user.email}) henüz personel olarak tanımlanmadı. Yöneticiden hesabını staff tablosuna eklemesini iste.</p>
          <form action="/auth/cikis" method="post" className="mt-5"><button className="font-semibold text-brand">Çıkış yap</button></form>
        </div>
      </main>
    );
  }
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar name={staff.full_name} role={staff.role} />
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-5 py-8 lg:px-9">{children}</main>
    </div>
  );
}
