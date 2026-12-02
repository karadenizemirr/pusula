"use client";
import { motion } from "motion/react";
const ROWS: [string, number, string][] = [["Türkçe", 80, "32"], ["Sosyal", 65, "13"], ["Matematik", 55, "22"], ["Fen", 58, "11,5"]];
export function ReportCard() {
  return (
    <motion.div initial={{ opacity: 0, y: 30, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: -1.5 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
      className="flex flex-col gap-5 rounded-[28px] bg-white p-7 text-ink shadow-[0_40px_90px_-30px_rgba(0,0,0,.6)]" aria-label="Örnek analiz karnesi">
      <div className="flex items-center justify-between gap-3"><strong className="text-[16px]">Analiz karnesi · örnek</strong><span className="rounded-full bg-brand-tint px-3 py-1 text-[12.5px] font-semibold text-brand">TYT · 3. deneme</span></div>
      <div className="grid grid-cols-3 gap-2.5">
        {[["Toplam net", "78,5"], ["Ardahan sırası", "12/64"], ["Fark", "+6,25"]].map(([a, b], i) => (
          <motion.div key={a} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 + i * 0.1 }} className="flex flex-col gap-1 rounded-2xl bg-paper p-3.5"><span className="text-[12px] text-muted">{a}</span><span className={`display text-[20px] ${i === 2 ? "text-ok" : ""}`}>{b}</span></motion.div>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        {ROWS.map(([a, p, v], i) => (
          <div key={a} className="flex items-center gap-3 text-[13.5px]">
            <span className="w-[86px]">{a}</span>
            <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EFEDE7]"><motion.span className="block h-full rounded-full bg-brand" initial={{ width: 0 }} animate={{ width: `${p}%` }} transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1], delay: 0.9 + i * 0.12 }} /></span>
            <span className="w-10 text-right font-semibold tnum">{v}</span>
          </div>
        ))}
      </div>
      <p className="text-[12.5px] text-muted">Örnek veri. Gerçek karnede konu bazlı yanlışlar ve gelişim grafiği de yer alır.</p>
    </motion.div>
  );
}
