import Image from "next/image";
import { signIn } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ hata?: string }> }) {
  const { hata } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-night p-6">
      <form action={signIn} className="flex w-full max-w-sm flex-col gap-5 rounded-2xl bg-white p-8">
        <Image src="/logo.svg" alt="Pusula" width={150} height={35} priority />
        <h1 className="font-display text-xl font-bold">Panel girişi</h1>
        {hata && <p role="alert" className="rounded-lg bg-[#FDE7E4] px-3 py-2 text-sm text-[#9B2C1F]">{hata}</p>}
        <label className="flex flex-col gap-1.5 text-sm font-semibold">E-posta
          <input name="email" type="email" required autoComplete="email" className="min-h-11 rounded-[10px] border-[1.5px] border-line px-3 font-normal outline-none focus:border-brand" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">Şifre
          <input name="password" type="password" required autoComplete="current-password" className="min-h-11 rounded-[10px] border-[1.5px] border-line px-3 font-normal outline-none focus:border-brand" />
        </label>
        <button className="min-h-12 rounded-[10px] bg-brand font-bold text-white hover:bg-brand-dark">Giriş yap</button>
      </form>
    </main>
  );
}
