"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="border-t border-line">
      {items.map((f, i) => {
        const on = open === i;
        return (
          <div key={f.q} className="border-b border-line">
            <h3>
              <button onClick={() => setOpen(on ? null : i)} aria-expanded={on} aria-controls={`sss-${i}`} className="flex w-full items-center justify-between gap-5 py-6 text-left text-[19px] font-semibold tracking-[-0.02em] sm:text-[21px]">
                {f.q}
                <motion.span animate={{ rotate: on ? 45 : 0 }} className="flex size-8 shrink-0 items-center justify-center text-muted"><Plus size={22} strokeWidth={1.6} aria-hidden="true" /></motion.span>
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {on && (
                <motion.div id={`sss-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                  <p className="max-w-[760px] whitespace-pre-line pb-7 text-[17px] leading-relaxed text-muted">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
