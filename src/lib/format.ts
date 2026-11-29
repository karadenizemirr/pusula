export const tl = (n: number | string | null | undefined) =>
  n == null ? "—" : new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 }).format(Number(n)) + " ₺";

export const date = (d: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  d ? new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", ...opts }).format(new Date(d)) : "—";

export const time = (d: string | Date | null | undefined) =>
  d ? new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" }).format(new Date(d)) : "—";

export const maskPhone = (p: string) => {
  const d = p.replace(/\D/g, "");
  return d.length >= 10 ? `${d.slice(-10, -7)} ••• ${d.slice(-4, -2)} ${d.slice(-2)}` : p;
};

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toLocaleUpperCase("tr-TR")).join("");

export const todayISO = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());

export const addDays = (iso: string, days: number) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const payLabel: Record<string, string> = { card: "Kredi kartı", cash: "Nakit", transfer: "Havale" };
