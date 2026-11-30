export function Gauge({ pct, size = 112, label }: { pct: number; size?: number; label?: string }) {
  const sw = size >= 90 ? 10 : 7, r = (size - sw - 4) / 2, c = 2 * Math.PI * r, p = Math.min(100, Math.max(0, pct));
  const color = p >= 90 ? "#C2341F" : p >= 70 ? "#E0A100" : "#2F5BFF";
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label ?? `%${p} dolu`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F1F0EC" strokeWidth={sw} />
      {p > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round"
        strokeDasharray={`${(c * p) / 100} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
      <text x="50%" y={size >= 90 ? "46%" : "50%"} textAnchor="middle" dominantBaseline="central" className="tnum" style={{ font: `600 ${Math.round(size * 0.2)}px var(--font-inter)`, fill: "#0D0F1A" }}>%{Math.round(p)}</text>
      {size >= 90 && <text x="50%" y="65%" textAnchor="middle" dominantBaseline="central" style={{ font: "500 11px var(--font-inter)", fill: "#8A8D99" }}>dolu</text>}
    </svg>
  );
}

/** Saat bazında bugün (çubuk) ve son 4 haftanın aynı gün ortalaması (çizgi). */
export function HourlyChart({ hours, today, avg, capacity, nowHour }: { hours: number[]; today: number[]; avg: number[]; capacity: number; nowHour: number }) {
  const W = 720, H = 220, pl = 32, pr = 8, pt = 12, pb = 26;
  const max = Math.max(capacity * 0.6, ...today, ...avg, 1);
  const top = Math.ceil(max / 10) * 10;
  const bw = (W - pl - pr) / hours.length;
  const y = (v: number) => pt + (H - pt - pb) * (1 - v / top);
  const line = avg.map((v, i) => `${i ? "L" : "M"}${pl + bw * i + bw / 2},${y(v)}`).join(" ");
  const ticks = [0, top / 2, top];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Saatlik doluluk: bugün ve son dört haftanın ortalaması">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pl} x2={W - pr} y1={y(t)} y2={y(t)} stroke="#EFEDE7" />
          <text x={pl - 8} y={y(t)} textAnchor="end" dominantBaseline="central" style={{ font: "500 11px var(--font-inter)", fill: "#8A8D99" }}>{Math.round(t)}</text>
        </g>
      ))}
      <line x1={pl} x2={W - pr} y1={y(capacity)} y2={y(capacity)} stroke="#C2341F" strokeDasharray="4 4" opacity={capacity <= top ? 0.5 : 0} />
      {hours.map((h, i) => {
        const v = today[i], past = h <= nowHour;
        return (
          <g key={h}>
            <rect x={pl + bw * i + bw * 0.18} y={y(v)} width={bw * 0.64} height={Math.max(0, y(0) - y(v))} rx="4"
              fill={h === nowHour ? "#FFD23F" : "#2F5BFF"} opacity={past ? 1 : 0.15}><title>{`${h}.00 · bugün ${v} kişi · ortalama ${avg[i].toFixed(1)}`}</title></rect>
            <text x={pl + bw * i + bw / 2} y={H - 8} textAnchor="middle" style={{ font: "500 11px var(--font-inter)", fill: h === nowHour ? "#0D0F1A" : "#8A8D99" }}>{h}</text>
          </g>
        );
      })}
      <path d={line} fill="none" stroke="#0D0F1A" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

export function Sparkbars({ values, label }: { values: number[]; label: string }) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex h-10 items-end gap-[3px]" role="img" aria-label={label}>
      {values.map((v, i) => <div key={i} className="flex-1 rounded-sm bg-brand" style={{ height: `${Math.max(6, (v / max) * 100)}%`, opacity: i === values.length - 1 ? 1 : 0.35 }} />)}
    </div>
  );
}
