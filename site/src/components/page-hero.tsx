"use client";
import { motion } from "motion/react";
const ease = [0.22, 1, 0.36, 1] as const;
export function PageHero({ eyebrow, title, lead, dark }: { eyebrow: string; title: React.ReactNode; lead?: string; dark?: boolean }) {
  return (
    <section className={dark ? "bg-night text-white" : "bg-white"}>
      <div className="mx-auto flex max-w-[980px] flex-col items-center gap-4 px-5 pb-14 pt-16 text-center sm:px-8 sm:pb-16 sm:pt-24">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className={`text-[17px] font-semibold ${dark ? "text-white/60" : "text-subtle"}`}>{eyebrow.toLocaleLowerCase("tr").replace(/(^|\s)\S/g, (c) => c.toLocaleUpperCase("tr"))}</motion.div>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.06 }} className="display text-[44px] leading-[1.05] sm:text-[64px] lg:text-[72px]">{title}</motion.h1>
        {lead && <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.16 }} className={`max-w-[680px] text-[19px] leading-[1.45] sm:text-[21px] ${dark ? "text-white/65" : "text-muted"}`}>{lead}</motion.p>}
      </div>
    </section>
  );
}
