"use client";
import Image from "next/image";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Coffee, Printer, Users, VolumeX } from "lucide-react";

export function Spaces({ odak, meydan }: { odak: number; meydan: number }) {
  const S = [
    { k: "odak", icon: VolumeX, e: "ODAK SALONU", t: "Bireysel sessiz çalışma", d: `${odak} bölmeli masa, her masada priz ve lamba. Konuşma yok, telefon sessizde; sadece sen ve hedefin.`, c: ["Tam sessizlik", "Kapaklı içecek", "Priz + lamba"], img: "/img/odak-2.webp", alt: "Odak Salonu" },
    { k: "meydan", icon: Users, e: "MEYDAN", t: "Birlikte çalışma", d: `${meydan} kişilik alan: duvar tezgâhı, yuvarlak masalar ve uzun masa. Arkadaşınla soru çözmek için.`, c: ["Alçak sesle sohbet", "İçecek serbest", "Soru tartışma"], img: "/img/meydan.webp", alt: "Meydan: yuvarlak masalar ve duvar tezgâhı" },
    { k: "mola", icon: Coffee, e: "MOLA", t: "Kahve barı", d: "Çay, filtre kahve, latte ve paketli atıştırmalık. Mola burada verilir; masada değil.", c: ["Her girişte ikram", "Üyeye özel fiyat"], img: "/img/bar.webp", alt: "Kahve barı" },
    { k: "kirtasiye", icon: Printer, e: "KIRTASİYE", t: "Fotokopi ve kırtasiye", d: "Fotokopi, baskı, tarama, spiral cilt, optik form ve temel kırtasiye. Dosyanı WhatsApp'tan gönder, çıkışta al.", c: ["Üyeye indirimli baskı", "WhatsApp'tan sipariş"], img: "/img/giris.webp", alt: "Giriş ve kırtasiye tezgâhı" },
  ];
  const [a, setA] = useState(0);
  const s = S[a];
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-10">
      <div role="tablist" aria-label="Alanlar" className="flex flex-col gap-2.5">
        {S.map((x, i) => {
          const on = i === a; const I = x.icon;
          return (
            <button key={x.k} role="tab" aria-selected={on} aria-controls="alan-panel" onClick={() => setA(i)} onMouseEnter={() => setA(i)}
              className={`relative flex items-start gap-4 overflow-hidden rounded-2xl p-5 text-left transition-colors duration-300 ${on ? "text-white" : "bg-white hover:bg-white/70"}`}>
              {on && <motion.span layoutId="space-bg" className="absolute inset-0 bg-night" transition={{ type: "spring", stiffness: 300, damping: 32 }} />}
              <span className={`relative flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors ${on ? "bg-accent text-night" : "bg-brand-tint text-brand"}`}><I size={22} aria-hidden="true" /></span>
              <span className="relative flex flex-col gap-1">
                <span className={`text-[12px] font-bold tracking-[.16em] ${on ? "text-accent" : "text-brand"}`}>{x.e}</span>
                <span className="text-[18px] font-bold">{x.t}</span>
                <AnimatePresence initial={false}>
                  {on && <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden text-[15px] leading-relaxed text-white/75 lg:hidden">{x.d}</motion.span>}
                </AnimatePresence>
              </span>
            </button>
          );
        })}
      </div>
      <div id="alan-panel" role="tabpanel" className="relative min-h-[340px] overflow-hidden rounded-[28px] bg-night sm:min-h-[460px]">
        <AnimatePresence mode="sync">
          <motion.div key={s.k} className="absolute inset-0" initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
            <Image src={s.img} alt={s.alt} fill sizes="(max-width: 1024px) 100vw, 680px" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/20 to-transparent" />
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-x-0 bottom-0 hidden flex-col gap-3 p-8 text-white lg:flex">
          <AnimatePresence mode="wait">
            <motion.div key={s.k} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.4 }} className="flex flex-col gap-3">
              <p className="max-w-[520px] text-[16.5px] leading-relaxed text-white/85">{s.d}</p>
              <div className="flex flex-wrap gap-2">{s.c.map((c) => <span key={c} className="rounded-full bg-white/15 px-3 py-1.5 text-[13.5px] font-semibold backdrop-blur">{c}</span>)}</div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
