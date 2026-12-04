import { notFound } from "next/navigation";
import { Shell } from "@/components/sidebar";
import { DashboardView, type DashData } from "@/components/dashboard-view";
import { HOURS } from "@/lib/time";
import type { Visit } from "@/lib/data";
import { Opener } from "./client";

/* Yerel tasarım önizlemesi. Canlıda (production) ya da bayrak yoksa 404 döner. */
export default async function Onizleme({ searchParams }: { searchParams: Promise<{ ac?: string }> }) {
  if (process.env.PANEL_PREVIEW !== "1" || process.env.NODE_ENV === "production") notFound();
  const { ac } = await searchParams;
  async function clock() { "use server"; }
  const t = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
  const shape = [4, 9, 16, 22, 26, 28, 31, 35, 38, 41, 37, 30, 24, 18, 11, 5];
  const avg = shape.map((v) => v * 0.9);
  const today = shape.map((v, i) => (i <= 10 ? Math.round(v * (1 + ((i * 7) % 5 - 2) / 20)) : 0));
  const days = Array.from({ length: 14 }, (_, i) => { const dt = new Date(Date.now() - (13 - i) * 864e5); return { day: dt.toISOString().slice(0, 10), label: new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short" }).format(dt), paket: [12000, 4000, 8000, 0, 16000, 4000, 36000, 8000, 4000, 12000, 6500, 4000, 20000, 14600][i], adisyon: [900, 1200, 850, 600, 1400, 1100, 1700, 950, 1300, 1250, 1000, 1500, 1600, 1400][i] }; });
  const V = (id: string, name: string | null, pkg: string, h: number, out?: number, hall = "odak"): Visit => ({ id, checked_in_at: t(h), checked_out_at: out != null ? t(out) : null, hall, members: name ? { full_name: name } : null, memberships: { pos_receipt_no: null, packages: { name: pkg } } });
  const d: DashData = {
    firstName: "Emirhan", greeting: "İyi akşamlar", dateLabel: "Cumartesi, 5 Aralık 2026",
    occ: { inside: 31, total: 72, pct: 43, odak: 24, meydan: 7, capOdak: 48, capMeydan: 24 },
    kpi: { entries: 58, entriesDelta: 6, entries14: [41, 44, 39, 52, 47, 55, 61, 43, 48, 46, 57, 50, 63, 58], revenue: 16000, revenueVsAvg: 38, rev14: days.map((x) => x.paket + x.adisyon), revNote: "3 paket · adisyon 1.400 ₺ · 7 gün ortalamasına göre", active: 142, newMonth: 9, new14: [1, 0, 2, 1, 0, 3, 2, 1, 0, 1, 2, 0, 3, 2], endingSoon: 2, stay: 252, stayVsAvg: 18, stay14: [210, 225, 230, 215, 240, 228, 260, 222, 235, 230, 245, 238, 250, 252] },
    hourly: { hours: HOURS, today, avg, nowHour: 18, peakHour: 17 },
    revDays: days, rev14Total: days.reduce((a, x) => a + x.paket + x.adisyon, 0),
    mix: [{ label: "Üyelik", value: 148000, color: "#2F5BFF" }, { label: "Tek giriş ve kart", value: 31400, color: "#FFD23F" }, { label: "Deneme kulübü", value: 45000, color: "#5B3BB0" }, { label: "Adisyon", value: 34200, color: "#0E8A5F" }, { label: "Dolap ve oda", value: 6600, color: "#B9BCC8" }],
    mixTotal: 265200,
    todo: { shiftOpen: true, overdue: { count: 2, sum: 4000 }, leads: 5, open: { done: 7, total: 7 }, close: { done: 0, total: 6 } },
    ending: [{ id: "m2", full_name: "Emre Kaya", package_name: "Aylık", days_left: 0, ends_on: new Date().toISOString().slice(0, 10), phone: "5339876543" }, { id: "m4", full_name: "Selin Demir", package_name: "Aylık", days_left: 2, ends_on: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), phone: "5321112233" }],
    freezes: [{ id: "f1", name: "Burak Şahin", starts_on: new Date().toISOString().slice(0, 10), ends_on: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10) }],
    visits: [V("1", "Elif Yıldız", "Aylık", 0.1), V("2", "Mert Aydın", "Yıllık", 0.3, 0.05), V("3", null, "Tek giriş", 0.6, undefined, "meydan"), V("4", "Zeynep Arslan", "Yıllık", 0.9), V("5", "Can Öztürk", "Aylık", 4, 0.8), V("6", "Ayşe Koç", "10'lu kart", 1.2, undefined, "meydan")],
  };
  return (
    <Shell name="Emirhan Karadeniz" role="admin" onShift="08.24" clockAction={clock} occ={{ inside: 31, total: 72, pct: 43, odak: 24, meydan: 7, capOdak: 48, capMeydan: 24 }}>
      <Opener ac={ac} />
      <DashboardView d={d} />
    </Shell>
  );
}
