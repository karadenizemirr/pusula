"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { submitLead } from "@/app/actions";

const field = "min-h-[52px] w-full rounded-xl border-[1.5px] border-line bg-white px-4 text-[16px] text-ink outline-none transition-colors placeholder:text-subtle focus:border-brand";
export function LeadForm({ exams, packages, note }: { exams: string[]; packages: string[]; note: string }) {
  const [state, action, pending] = useActionState(submitLead, null);
  const [pick, setPick] = useState(packages[1] ?? packages[0]);
  const [t] = useState(() => Date.now());
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-white p-6 text-ink shadow-[0_30px_80px_-30px_rgba(13,15,26,.55)] sm:p-9">
      <AnimatePresence mode="wait">
        {state?.ok ? (
          <motion.div key="ok" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="flex min-h-[420px] flex-col items-center justify-center gap-4 text-center" role="status">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }} className="flex size-20 items-center justify-center rounded-full bg-brand-tint text-brand"><CheckCircle2 size={40} /></motion.span>
            <h3 className="display text-[28px]">{state.duplicate ? "Kaydın zaten bizde." : "Ön kaydın alındı!"}</h3>
            <p className="max-w-[380px] text-[16px] leading-relaxed text-muted">En kısa sürede seni arayıp paketleri anlatacağız. Acelen varsa WhatsApp&apos;tan da yazabilirsin.</p>
          </motion.div>
        ) : (
          <motion.form key="form" action={action} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5"><h3 className="display text-[26px] sm:text-[28px]">Ön kayıt formu</h3><p className="text-[15px] text-muted">{note}</p></div>
            <input type="hidden" name="t" value={t} />
            <div aria-hidden="true" className="absolute -left-[9999px]"><label>Web sitesi<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-[14px] font-semibold">Ad soyad<input name="name" required minLength={3} autoComplete="name" placeholder="Adın ve soyadın" className={field} /></label>
              <label className="flex flex-col gap-2 text-[14px] font-semibold">Telefon<input name="phone" required type="tel" inputMode="tel" autoComplete="tel" placeholder="05xx xxx xx xx" className={field} /></label>
              <label className="flex flex-col gap-2 text-[14px] font-semibold">Hazırlandığın sınav
                <select name="exam" defaultValue="" className={field}><option value="">Seç</option>{exams.map((e) => <option key={e} value={e}>{e}</option>)}</select></label>
              <label className="flex flex-col gap-2 text-[14px] font-semibold">Veli telefonu <span className="-mt-1 text-[12.5px] font-normal text-muted">18 yaş altıysan</span><input name="guardian" type="tel" inputMode="tel" placeholder="İsteğe bağlı" className={field} /></label>
            </div>
            <fieldset className="flex flex-col gap-2.5">
              <legend className="pb-2.5 text-[14px] font-semibold">İlgilendiğin paket</legend>
              <div className="flex flex-wrap gap-2">
                {packages.map((p) => (
                  <label key={p} className={`relative inline-flex min-h-11 cursor-pointer items-center rounded-full border-[1.5px] px-4 text-[15px] font-medium transition-colors ${pick === p ? "border-brand bg-brand-tint text-brand" : "border-line hover:border-ink"}`}>
                    <input type="radio" name="interest" value={p} checked={pick === p} onChange={() => setPick(p)} className="sr-only" />{p}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="flex items-start gap-3 text-[14px] leading-relaxed text-muted">
              <input type="checkbox" name="kvkk" required className="mt-0.5 size-5 shrink-0 accent-brand" />
              <span><Link href="/kvkk" target="_blank" className="font-semibold text-brand underline-offset-4 hover:underline">KVKK aydınlatma metnini</Link> okudum; ön kayıt için aranmayı kabul ediyorum.</span>
            </label>
            {state?.error && <p role="alert" className="rounded-xl bg-[#FDECEA] px-4 py-3 text-[14.5px] font-semibold text-bad">{state.error}</p>}
            <button disabled={pending} className="group flex min-h-14 items-center justify-center gap-2 rounded-full bg-brand text-[17px] font-semibold text-white transition-all hover:bg-brand-dark active:scale-[.98] disabled:opacity-70">
              {pending ? <><Loader2 className="animate-spin" size={20} aria-hidden="true" />Gönderiliyor</> : "Ön kaydımı gönder"}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
