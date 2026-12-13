"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CheckCircle2, Loader2, X } from "lucide-react";
import { digitalLead } from "@/app/actions";
import type { Digital } from "@/lib/data";
import { tl } from "@/lib/format";

const field = "min-h-12 w-full rounded-xl border border-line bg-white px-4 text-[16px] outline-none focus:border-brand";

/** Resmî logo yüklüyse onu, değilse ürün adını sade bir yazıyla gösterir (logo taklidi yapılmaz). */
export function DigitalMark({ d, h = 40, light }: { d: Pick<Digital, "name" | "logo" | "color">; h?: number; light?: boolean }) {
  if (d.logo) return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={d.logo} alt={d.name} style={{ height: h }} className="w-auto max-w-[200px] object-contain object-left" />
  );
  return <span className={`font-semibold tracking-[-0.02em] ${light ? "text-white" : ""}`} style={{ fontSize: h * 0.6, lineHeight: `${h}px`, color: light ? undefined : d.color }}>{d.name}</span>;
}

export function DigitalCard({ d, onAsk, compact }: { d: Digital; onAsk: (d: Digital) => void; compact?: boolean }) {
  return (
    <article className="relative flex h-full flex-col gap-6 overflow-hidden rounded-[28px] bg-white p-7 ring-1 ring-line sm:p-9">
      <div className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full opacity-[0.09] blur-2xl" style={{ background: d.color }} aria-hidden="true" />
      <div className="flex min-h-12 items-center"><DigitalMark d={d} h={compact ? 36 : 44} /></div>
      <div className="flex flex-col gap-3">
        {d.tagline && <h3 className="text-[22px] font-semibold leading-snug tracking-[-0.02em] sm:text-[24px]">{d.tagline}</h3>}
        {!compact && d.description && <p className="text-[16px] leading-relaxed text-muted">{d.description}</p>}
        {d.audience.length > 0 && <div className="flex flex-wrap gap-1.5">{d.audience.map((a) => <span key={a} className="rounded-full px-3 py-1 text-[13px] font-semibold" style={{ background: d.color + "14", color: d.color }}>{a}</span>)}</div>}
      </div>
      <ul className="grid gap-2.5 sm:grid-cols-2">{d.features.slice(0, compact ? 4 : 8).map((f) => <li key={f} className="flex gap-2.5 text-[15px]"><Check size={17} strokeWidth={2.5} className="mt-0.5 shrink-0" style={{ color: d.color }} aria-hidden="true" />{f}</li>)}</ul>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
        <div className="flex flex-col"><span className="text-[20px] font-semibold">{d.price != null ? tl(d.price) : "Pusula'ya özel fiyat"}</span><span className="text-[13.5px] text-muted">{d.price_note ?? "Kasada ya da WhatsApp'tan bilgi al"}</span></div>
        <button onClick={() => onAsk(d)} className="inline-flex min-h-12 items-center rounded-full px-6 text-[15.5px] font-medium text-white transition-[filter] hover:brightness-110" style={{ background: d.color }}>Pusula&apos;dan al</button>
      </div>
    </article>
  );
}

export function DigitalGrid({ items, compact }: { items: Digital[]; compact?: boolean }) {
  const [ask, setAsk] = useState<Digital | null>(null);
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-2">{items.map((d) => <DigitalCard key={d.slug} d={d} onAsk={setAsk} compact={compact} />)}</div>
      <AnimatePresence>{ask && <AskSheet key={ask.slug} d={ask} onClose={() => setAsk(null)} />}</AnimatePresence>
    </>
  );
}

function AskSheet({ d, onClose }: { d: Digital; onClose: () => void }) {
  const [state, action, pending] = useActionState(digitalLead, null);
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={`${d.name} bilgi talebi`} onClick={(x) => x.stopPropagation()} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="relative flex w-full max-w-[480px] flex-col gap-5 rounded-t-[28px] bg-white p-6 sm:rounded-[28px] sm:p-8">
        <button onClick={onClose} aria-label="Kapat" className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-paper text-muted hover:text-ink"><X size={18} /></button>
        <DigitalMark d={d} h={36} />
        {state?.ok ? (
          <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle2 size={48} className="text-ok" aria-hidden="true" />
            <strong className="text-[20px]">{state.duplicate ? "Talebin zaten bize ulaştı" : "Talebin alındı"}</strong>
            <p className="max-w-[340px] text-[15px] text-muted">Pusula ekibi seni arayıp paket seçeneklerini ve kurum fiyatını anlatacak.</p>
          </div>
        ) : (
          <form action={action} className="flex flex-col gap-3">
            <p className="text-[15px] text-muted">Bilgilerini bırak; {d.name} paketlerini, Pusula&apos;ya özel fiyatı ve taksit seçeneklerini anlatalım.</p>
            <input type="hidden" name="product" value={d.name} />
            <div aria-hidden="true" className="absolute -left-[9999px]"><input name="website" tabIndex={-1} autoComplete="off" /></div>
            <input name="name" required minLength={3} placeholder="Ad soyad" aria-label="Ad soyad" autoComplete="name" className={field} autoFocus />
            <input name="phone" required type="tel" placeholder="Telefon" aria-label="Telefon" autoComplete="tel" className={field} />
            <select name="exam" defaultValue="" aria-label="Hazırlandığın sınav" className={field}><option value="">Hazırlandığın sınav (isteğe bağlı)</option>{["YKS", "LGS", "KPSS", "Diğer"].map((x) => <option key={x}>{x}</option>)}</select>
            <label className="flex items-start gap-2.5 text-[13.5px] text-muted"><input type="checkbox" name="kvkk" required className="mt-0.5 size-[18px] accent-brand" /><span><Link href="/kvkk" target="_blank" className="font-semibold text-brand">KVKK metnini</Link> okudum, bilgi için aranmayı kabul ediyorum.</span></label>
            {state?.error && <p role="alert" className="text-[14px] font-semibold text-bad">{state.error}</p>}
            <button disabled={pending} className="mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-full text-[16px] font-medium text-white disabled:opacity-70" style={{ background: d.color }}>{pending && <Loader2 size={17} className="animate-spin" aria-hidden="true" />}Beni arayın</button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}
