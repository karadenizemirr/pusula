import Image from "next/image";
import { signIn } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ hata?: string }> }) {
  const { hata } = await searchParams;
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-brand p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Image src="/logo-beyaz.svg" alt="Pusula" width={150} height={35} priority />
        <svg viewBox="0 0 54 52" className="absolute -bottom-24 -right-24 size-[520px] text-accent" aria-hidden="true"><polygon fill="currentColor" points="27,0 54,52 36,52 27,32 18,52 0,52" /></svg>
        <div className="relative max-w-md">
          <p className="font-display text-[40px] font-bold leading-tight">Hedefine <span className="bg-accent px-2 text-night">yol al.</span></p>
          <p className="mt-4 text-[15px] text-white/80">Üyeler, kasa, doluluk ve raporlar tek panelde.</p>
        </div>
        <span className="relative text-[13px] text-white/70">Pusula Kütüphane &amp; Kafe · Ardahan</span>
      </section>
      <section className="flex items-center justify-center bg-paper p-6">
        <form action={signIn} className="flex w-full max-w-sm flex-col gap-5">
          <Image src="/logo.svg" alt="Pusula" width={130} height={30} priority className="lg:hidden" />
          <div>
            <h1 className="text-[26px] font-semibold tracking-tight">Panele giriş</h1>
            <p className="mt-1 text-[14px] text-muted">Personel hesabınla devam et.</p>
          </div>
          {hata && <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{hata}</p>}
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">E-posta
            <input name="email" type="email" required autoComplete="email" className="h-11 rounded-xl border border-line bg-white px-3.5 text-[14px] font-normal outline-none focus:border-brand focus:ring-4 focus:ring-brand/10" />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Şifre
            <input name="password" type="password" required autoComplete="current-password" className="h-11 rounded-xl border border-line bg-white px-3.5 text-[14px] font-normal outline-none focus:border-brand focus:ring-4 focus:ring-brand/10" />
          </label>
          <button className="h-11 rounded-xl bg-brand text-[15px] font-semibold text-white shadow-[0_1px_2px_rgba(47,91,255,.35)] hover:bg-brand-dark">Giriş yap</button>
        </form>
      </section>
    </main>
  );
}
