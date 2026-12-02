"use client";
import { motion } from "motion/react";
const ease = [0.22, 1, 0.36, 1] as const;
export function PageHero({ eyebrow, title, lead, dark }: { eyebrow: string; title: React.ReactNode; lead?: string; dark?: boolean }) {
  return (
    <section className={`relative overflow-hidden ${dark ? "grain bg-night text-white" : "bg-paper"}`}>
      <div aria-hidden="true" className={`pointer-events-none absolute -right-32 -top-32 size-[420px] rounded-full blur-3xl ${dark ? "bg-brand/30" : "bg-brand-tint"}`} />
      <div className="relative mx-auto flex max-w-[1200px] flex-col gap-5 px-5 pb-16 pt-16 sm:px-8 sm:pb-20 sm:pt-24">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className={`flex items-center gap-2.5 text-[13px] font-bold tracking-[.16em] ${dark ? "text-accent" : "text-brand"}`}><span aria-hidden="true" className={`h-[2px] w-6 rounded-full ${dark ? "bg-accent" : "bg-brand"}`} />{eyebrow}</motion.div>
        <motion.h1 initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease, delay: 0.08 }} className="display max-w-[900px] text-[42px] leading-[1.05] sm:text-[64px]">{title}</motion.h1>
        {lead && <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease, delay: 0.2 }} className={`max-w-[640px] text-[18px] leading-relaxed ${dark ? "text-white/75" : "text-muted"}`}>{lead}</motion.p>}
      </div>
    </section>
  );
}
