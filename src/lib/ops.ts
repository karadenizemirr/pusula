export const CATEGORY: Record<string, string> = { bar: "Bar", atistirmalik: "Atıştırmalık", kirtasiye: "Kırtasiye", fotokopi: "Fotokopi", diger: "Diğer" };
export const SOURCE: Record<string, string> = { paket: "Paket satışı", tek_giris: "Tek giriş", taksit: "Taksit tahsilatı", adisyon: "Adisyon", oda: "Oda kiralama", iade: "İade" };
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

export const EXPENSE: Record<string, string> = { kira: "Kira", maas: "Maaş", sgk: "SGK / prim", elektrik: "Elektrik", dogalgaz: "Doğalgaz", su: "Su", internet: "İnternet / telefon", tedarik_bar: "Bar tedariği", tedarik_kirtasiye: "Kırtasiye tedariği", kitapcik: "Deneme kitapçığı", bakim: "Bakım / onarım", pazarlama: "Pazarlama", vergi: "Vergi / harç", muhasebe: "Muhasebe", diger: "Diğer" };
export const FIXED = ["kira", "maas", "sgk", "internet", "muhasebe"];
export const monthRange = (ym: string) => { // "2026-11"
  const [y, m] = ym.split("-").map(Number);
  const first = `${ym}-01`; const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
  return { first, next, from: dayStart(first), to: dayStart(next), label: new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric" }).format(new Date(`${first}T12:00:00Z`)) };
};
export const lastMonths = (n: number, today: string) => Array.from({ length: n }, (_, i) => { const d = new Date(`${today.slice(0, 7)}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() - i); return d.toISOString().slice(0, 7); });
export async function perms(supabase: { from: (t: string) => any }) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const { data } = await supabase.from("settings").select("value").eq("key", "staff_permissions").maybeSingle();
  return (data?.value ?? {}) as Record<string, boolean>;
}

/** Kodda adıyla kullanılan paketler: silinemez, kodu değişmez. */
export const SYSTEM_PACKAGES = ["tek_giris", "dolap", "rota_saat"];
export const PACKAGE_KINDS: Record<string, string> = { single_entry: "Tek giriş / kart", membership: "Üyelik", combo: "Kombine", club: "Deneme kulübü", locker: "Dolap", room_hourly: "Oda (saatlik)" };
