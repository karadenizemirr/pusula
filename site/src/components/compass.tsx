"use client";
import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";


/** Pusula logosundaki "A" oku: marka işareti ve iğne olarak kullanılır (logo.svg ile aynı geometri). */
export const MARK_POINTS = "38.94,0 77.88,75 51.92,75 38.94,46.15 25.96,75 0,75";
export function Mark({ className = "", color = "#2F5BFF" }: { className?: string; color?: string }) {
  return <svg viewBox="0 0 77.88 75" className={className} aria-hidden="true"><polygon points={MARK_POINTS} fill={color} /></svg>;
}

/** Hero işareti: logo oku aşağıdan gelir, iğne gibi salınıp kuzeye oturur. */
export function HeroMark() {
  return (
    <motion.div initial={{ opacity: 0, y: 18, rotate: -35 }} animate={{ opacity: 1, y: 0, rotate: [-35, 18, -9, 4, 0] }} transition={{ duration: 1.8, ease: "easeOut", times: [0, 0.35, 0.6, 0.8, 1] }} style={{ originY: "70%" }}>
      <Mark className="h-11 w-auto sm:h-12" />
    </motion.div>
  );
}

/** Bölüm başlığındaki küçük iğne: görünür olunca kendi yönüne döner. */
export function Bearing({ deg, label, light }: { deg: number; label: string; light?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <div ref={ref} className={`flex items-center gap-2.5 text-[15px] font-semibold sm:text-[16px] ${light ? "text-white/65" : "text-subtle"}`}>
      <span className={`flex size-7 items-center justify-center rounded-full border ${light ? "border-white/20 bg-white/5" : "border-line bg-white"}`}>
        <motion.svg viewBox="-11 -12 100 100" width="15" height="15" aria-hidden="true" initial={{ rotate: deg + 160 }} animate={inView ? { rotate: deg } : {}} transition={{ type: "spring", stiffness: 60, damping: 9, delay: 0.1 }}>
          <polygon points={MARK_POINTS} fill={light ? "#FFD23F" : "#2F5BFF"} />
        </motion.svg>
      </span>
      <span className="num text-[12.5px]">{String(deg).padStart(3, "0")}°</span>
      <span aria-hidden="true" className={`h-px w-4 ${light ? "bg-white/25" : "bg-line"}`} />
      <span>{label}</span>
    </div>
  );
}

/** Fosforlu kalem: görünür olunca altını sarıyla çizer. */
export function Hl({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [on, setOn] = useState(false);
  useEffect(() => { if (!inView) return; const t = setTimeout(() => setOn(true), delay * 1000); return () => clearTimeout(t); }, [inView, delay]);
  return <span ref={ref} className={`hl ${on ? "in" : ""}`}>{children}</span>;
}
