"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { registerEvent } from "@/app/actions";

const field = "min-h-12 w-full rounded-xl border border-line bg-white px-4 text-[16px] outline-none focus:border-brand";
export function EventRegister({ id, full }: { id: string; full: boolean }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(registerEvent, null);
  if (full) return <span className="inline-flex min-h-11 items-center rounded-full bg-paper px-4 text-[14px] font-semibold text-muted">Kontenjan doldu</span>;
  if (state?.ok) return <span role="status" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#E7F6EF] px-4 text-[14.5px] font-semibold text-ok"><CheckCircle2 size={18} aria-hidden="true" />{state.duplicate ? "Zaten kayıtlısın" : "Kaydın alındı"}</span>;
  return (
    <div className={`flex flex-col gap-3 ${open ? "order-last w-full" : ""}`}>
      {!open && <button onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center self-start rounded-full bg-brand px-5 text-[15px] font-medium text-white transition-colors hover:bg-brand-dark">Yerimi ayır</button>}
      <AnimatePresence>
        {open && (
          <motion.form action={action} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="flex flex-col gap-3 overflow-hidden">
            <input type="hidden" name="event" value={id} />
            <div aria-hidden="true" className="absolute -left-[9999px]"><input name="website" tabIndex={-1} autoComplete="off" /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input name="name" required minLength={3} placeholder="Ad soyad" aria-label="Ad soyad" autoComplete="name" className={field} />
              <input name="phone" required type="tel" placeholder="Telefon" aria-label="Telefon" autoComplete="tel" className={field} />
            </div>
            <label className="flex items-start gap-2.5 text-[13.5px] text-muted"><input type="checkbox" name="kvkk" required className="mt-0.5 size-[18px] accent-brand" /><span><Link href="/kvkk" target="_blank" className="font-semibold text-brand">KVKK metnini</Link> okudum, kayıt için aranmayı kabul ediyorum.</span></label>
            {state?.error && <p role="alert" className="text-[14px] font-semibold text-bad">{state.error}</p>}
            <button disabled={pending} className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-brand px-5 text-[15px] font-medium text-white disabled:opacity-70">{pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}Kaydımı tamamla</button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
