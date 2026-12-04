import Image from "next/image";
import { BarChart3, QrCode, ShieldCheck, Users } from "lucide-react";
import { signIn } from "./actions";

const FEATURES = [
  { icon: QrCode, t: "Kasa ve giriş-çıkış", s: "QR okut, tek giriş sat, içeridekileri yönet" },
  { icon: Users, t: "Üyeler ve paketler", s: "Kayıt, satış, dondurma ve taksit tek yerde" },
  { icon: BarChart3, t: "Canlı dashboard", s: "Doluluk, ciro ve yapılacaklar anlık" },
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ hata?: string }> }) {
  const { hata } = await searchParams;
  const input = "h-12 rounded-xl border border-line bg-white px-3.5 text-[15px] font-normal outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/10";
  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-night p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-32 -top-40 size-[560px] rounded-full bg-brand/45 blur-[130px]" />
          <div className="absolute -bottom-48 -left-24 size-[480px] rounded-full bg-accent/20 blur-[130px]" />
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.045)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.045)_1px,transparent_1px)] [background-size:36px_36px] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]" />
        </div>
        <Image src="/logo-beyaz.svg" alt="Pusula" width={150} height={35} priority className="relative" style={{ height: "auto" }} />
        <div className="relative flex max-w-md flex-col gap-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12.5px] font-medium text-white/80 ring-1 ring-white/10"><span className="size-2 rounded-full bg-[#4ADE9B]" aria-hidden="true" />Yönetim paneli</span>
            <p className="font-display mt-5 text-[42px] font-bold leading-[1.05]">Hedefine <span className="bg-accent px-2 text-night">yol al.</span></p>
            <p className="mt-4 text-[15.5px] leading-relaxed text-white/70">Pusula&apos;nın kasası, üyeleri ve raporları tek ekranda.</p>
          </div>
          <ul className="flex flex-col gap-3">
            {FEATURES.map((f) => (
              <li key={f.t} className="flex items-center gap-3.5 rounded-2xl bg-white/[0.05] p-3.5 ring-1 ring-white/10 backdrop-blur">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-accent"><f.icon size={19} aria-hidden="true" /></span>
                <span className="flex flex-col"><span className="text-[14.5px] font-semibold">{f.t}</span><span className="text-[13px] text-white/60">{f.s}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <span className="relative text-[13px] text-white/50">Pusula Kütüphane &amp; Kafe · Ardahan</span>
      </section>
      <section className="relative flex items-center justify-center p-6">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(#0D0F1A0F_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_at_center,transparent_35%,#000)]" />
        <form action={signIn} className="rise relative flex w-full max-w-[420px] flex-col gap-5 rounded-3xl border border-line bg-white p-7 shadow-pop sm:p-9">
          <Image src="/logo.svg" alt="Pusula" width={130} height={30} priority className="lg:hidden" style={{ height: "auto" }} />
          <div>
            <h1 className="text-[26px] font-semibold tracking-tight">Panele giriş</h1>
            <p className="mt-1 text-[14px] text-muted">Personel hesabınla devam et.</p>
          </div>
          {hata && <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{hata}</p>}
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">E-posta
            <input name="email" type="email" required autoComplete="email" className={input} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Şifre
            <input name="password" type="password" required autoComplete="current-password" className={input} />
          </label>
          <button className="h-12 rounded-xl bg-brand text-[15px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(47,91,255,.7)] transition hover:bg-brand-dark active:scale-[.99]">Giriş yap</button>
          <p className="flex items-center justify-center gap-1.5 text-[12.5px] text-subtle"><ShieldCheck size={14} aria-hidden="true" />Oturumun bu cihazda güvenle saklanır.</p>
        </form>
      </section>
    </main>
  );
}
