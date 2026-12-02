const TZ = "Europe/Istanbul";
export const tl = (n: number) => `${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: n % 1 ? 2 : 0 }).format(n)} ₺`;
export const fmt = (iso: string | Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, ...o }).format(new Date(iso));
export const clock = (iso: string) => fmt(iso, { hour: "2-digit", minute: "2-digit" }).replace(":", ".");
export const waLink = (num: string, text?: string) => `https://wa.me/${num.replace(/\D/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
export const telLink = (p: string) => `tel:+90${p.replace(/\D/g, "").slice(-10)}`;
export const hm = (m: number) => `${Math.floor(m / 60)} sa ${String(m % 60).padStart(2, "0")} dk`;
export const EVENT_KINDS: Record<string, string> = { soylesi: "Söyleşi", kitap: "Kitap sohbeti", meydan: "Meydan okuma", atolye: "Atölye", deneme: "Deneme", diger: "Etkinlik" };
export const MENU_CATS: Record<string, string> = { bar: "Kahve barı", atistirmalik: "Atıştırmalık", fotokopi: "Fotokopi ve baskı", kirtasiye: "Kırtasiye", diger: "Diğer" };
