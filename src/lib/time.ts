export const ist = (d: Date) => {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short" }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)!.value;
  return { day: `${g("year")}-${g("month")}-${g("day")}`, hour: Number(g("hour")), wd: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(g("weekday")) };
};
export const startOfDayISO = (day: string) => new Date(`${day}T00:00:00+03:00`).toISOString();
export const HOURS = Array.from({ length: 16 }, (_, i) => i + 8);

/** Ziyaretleri saat dilimlerine yayar: her saat için o saatte içeride olan kişi sayısı. */
export function hourlyPresence(visits: { checked_in_at: string; checked_out_at: string | null }[], day: string, now = Date.now()) {
  const out = HOURS.map(() => 0);
  for (const v of visits) {
    const a = new Date(v.checked_in_at).getTime();
    const b = v.checked_out_at ? new Date(v.checked_out_at).getTime() : Math.min(now, a + 4 * 3600e3);
    for (let t = Math.floor(a / 3600e3) * 3600e3; t < b; t += 3600e3) {
      const p = ist(new Date(t));
      if (p.day !== day) continue;
      const i = HOURS.indexOf(p.hour);
      if (i >= 0) out[i]++;
    }
  }
  return out;
}
