export const CATEGORY: Record<string, string> = { bar: "Bar", atistirmalik: "Atıştırmalık", kirtasiye: "Kırtasiye", fotokopi: "Fotokopi", diger: "Diğer" };
export const SOURCE: Record<string, string> = { paket: "Paket satışı", tek_giris: "Tek giriş", taksit: "Taksit tahsilatı", adisyon: "Adisyon", iade: "İade" };
export const LEAD: Record<string, string> = { new: "Yeni", contacted: "Arandı", waitlist: "Bekleme listesi", converted: "Üye oldu", lost: "Vazgeçti" };
export const PAY = [
  { v: "cash", l: "Nakit" },
  { v: "card", l: "Kart" },
  { v: "transfer", l: "Havale" },
] as const;

export type Discount = { code: string; label: string; pct: number; packages: string[] };

/** wa.me bağlantısı: 10 haneli telefon + hazır mesaj */
export const waLink = (phone: string | null | undefined, text?: string) => {
  const d = (phone ?? "").replace(/\D/g, "").slice(-10);
  return `https://wa.me/90${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
};

export const rpcError = (m: string | undefined) => (m ?? "İşlem başarısız.").replace(/^.*?ERROR:\s*/, "");

/** Türkiye saatine göre bir günün başlangıcı (ISO) */
export const dayStart = (iso: string) => new Date(`${iso}T00:00:00+03:00`).toISOString();

/** settings.member_cap: sayı ya da tanımsız ("null") */
export const capOf = (v: unknown): number | null => { const n = Number(v); return v == null || v === "null" || !Number.isFinite(n) || n <= 0 ? null : n; };
