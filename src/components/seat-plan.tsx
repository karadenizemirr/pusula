"use client";
export type PlanSeat = { id: string; code: string; zone: string; x: number; y: number; w: number; h: number; face: string; active: boolean; status: "free" | "booked" | "arrived"; who?: string; at?: string };
const W = 12.5, D = 33.5, X0 = 13.4;
const sx = (y: number) => W - y, sy = (x: number) => D - x;
const box = (x0: number, x1: number, y0: number, y1: number) => ({ x: sx(y1), y: sy(x1), width: y1 - y0, height: x1 - x0 });
const C = { free: ["#fff", "#2F5BFF", "#2F5BFF"], booked: ["#FFE79A", "#E0A100", "#7A5200"], arrived: ["#CFEFE0", "#0E8A5F", "#0E6B4A"], off: ["#EEECE7", "#C9C5BB", "#A3A6B1"] } as const;

export function SeatPlan({ seats, sel, onPick }: { seats: PlanSeat[]; sel?: string | null; onPick?: (id: string) => void }) {
  const H = D - X0;
  const T = ({ x, y, t, size = 0.3, fill = "#8A8D99" }: { x: number; y: number; t: string; size?: number; fill?: string }) =>
    <text x={x} y={y} fontSize={size} fill={fill} fontWeight={700} textAnchor="middle" dominantBaseline="middle">{t}</text>;
  return (
    <svg viewBox={`-0.4 -0.4 ${W + 0.8} ${H + 1.6}`} className="mx-auto block h-auto w-full max-w-[520px] select-none" role="img" aria-label="Salon planı">
      <rect {...box(21.7, D, 0, W)} fill="#EEF2FF" />
      <rect {...box(X0, 21.7, 0, 9)} fill="#FBF7E8" />
      <rect {...box(13.9, 21.7, 9, W)} fill="#F1F0EC" />
      <rect {...box(23.9, 29.4, 7.1, W)} fill="#E4E2DC" />
      <line x1={sx(0)} y1={sy(21.7)} x2={sx(9)} y2={sy(21.7)} stroke="#2F5BFF" strokeWidth={0.08} strokeDasharray="0.35 0.18" />
      <path d={`M0 ${H} V0 H${W} V${H}`} fill="none" stroke="#0D0F1A" strokeWidth={0.12} />
      <rect {...box(14.2, 19.2, 1.95, 2.85)} rx={0.12} fill="#E7DCC0" />
      {[[15.7, 7], [18.5, 7]].map(([x, y]) => <circle key={x} cx={sx(y)} cy={sy(x)} r={0.45} fill="#E7DCC0" />)}
      <T x={sx(10.75)} y={sy(26.6)} t="SERVİS" />
      <T x={sx(10.75)} y={sy(17.8)} t="ROTA" />
      <T x={W / 2} y={H + 0.8} t="↓ GİRİŞ" fill="#0D0F1A" />
      {seats.map((s) => {
        const k = !s.active ? "off" : s.status, [fill, stroke, txt] = C[k];
        const cx = sx(s.y), cy = sy(s.x), on = s.id === sel;
        return (
          <g key={s.id} onClick={() => onPick?.(s.id)} style={{ cursor: onPick ? "pointer" : "default" }}>
            <title>{`${s.code}${s.who ? ` · ${s.who}` : ""}${s.at ? ` · ${s.at}` : ""}${!s.active ? " · kapalı" : ""}`}</title>
            {s.zone === "odak"
              ? <rect x={cx - s.h / 2} y={cy - s.w / 2} width={s.h} height={s.w} rx={0.08} fill={fill} stroke={on ? "#0D0F1A" : stroke} strokeWidth={on ? 0.12 : 0.06} />
              : <circle cx={cx} cy={cy} r={0.34} fill={fill} stroke={on ? "#0D0F1A" : stroke} strokeWidth={on ? 0.12 : 0.06} />}
            <text x={cx} y={cy} fontSize={s.zone === "odak" ? 0.27 : 0.24} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill={txt} style={{ pointerEvents: "none" }}>{s.code.slice(2)}</text>
          </g>
        );
      })}
    </svg>
  );
}
