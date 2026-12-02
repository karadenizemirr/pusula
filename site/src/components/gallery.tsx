"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export function Gallery({ items }: { items: { url: string; alt: string }[] }) {
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    if (i === null) return;
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") setI(null); if (e.key === "ArrowRight") setI((x) => (x! + 1) % items.length); if (e.key === "ArrowLeft") setI((x) => (x! - 1 + items.length) % items.length); };
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, [i, items.length]);
  const span = (k: number) => (k % 5 === 0 ? "sm:col-span-2 sm:row-span-2" : "");
  return (
    <>
      <div className="grid auto-rows-[180px] grid-cols-2 gap-3 sm:auto-rows-[210px] sm:grid-cols-4 sm:gap-4">
        {items.map((g, k) => (
          <motion.button key={g.url + k} onClick={() => setI(k)} aria-label={`Büyüt: ${g.alt}`} className={`group relative overflow-hidden rounded-2xl ${span(k)} ${k === 0 ? "col-span-2 row-span-2" : ""}`}
            initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: k * 0.06 }}>
            <Image src={g.url} alt={g.alt} fill sizes="(max-width: 640px) 50vw, 33vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
          </motion.button>
        ))}
      </div>
      <AnimatePresence>
        {i !== null && (
          <motion.div className="fixed inset-0 z-[60] flex items-center justify-center bg-night/95 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Galeri" onClick={() => setI(null)}>
            <motion.div key={i} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="relative h-[78vh] w-full max-w-[1200px]" onClick={(e) => e.stopPropagation()}>
              <Image src={items[i].url} alt={items[i].alt} fill sizes="100vw" className="object-contain" />
            </motion.div>
            <p className="absolute bottom-6 left-0 right-0 text-center text-[14px] text-white/70">{items[i].alt}</p>
            <button onClick={() => setI(null)} aria-label="Kapat" className="absolute right-4 top-4 flex size-12 items-center justify-center rounded-full bg-white/10 text-white"><X /></button>
            {items.length > 1 && <>
              <button onClick={(e) => { e.stopPropagation(); setI((i - 1 + items.length) % items.length); }} aria-label="Önceki" className="absolute left-4 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white"><ChevronLeft /></button>
              <button onClick={(e) => { e.stopPropagation(); setI((i + 1) % items.length); }} aria-label="Sonraki" className="absolute right-4 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white"><ChevronRight /></button>
            </>}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
