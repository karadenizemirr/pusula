export const CHECKLISTS = {
  opening: [
    "Alarm kapat, ışık ve havalandırmayı aç",
    "Isıtmayı kontrol et (kışın açılıştan 30 dk önce)",
    "Kahve makinesi ve öğütücü ısındı, ilk shot test edildi",
    "Fotokopi makinesi açık, kâğıt ve toner dolu",
    "Masalar, prizler ve Wi-Fi kontrol edildi",
    "Kasa açılış tutarı sayıldı, POS açık",
    "Tuvaletler kontrol edildi",
  ],
  closing: [
    "Son giriş duyurusu (kapanıştan 1 saat önce), son çağrı (15 dk önce)",
    "Unutulan eşyalar kayıp-bulunmuş kutusuna",
    "Bar temizliği, makine geri yıkama",
    "Gün sonu raporu: giriş, üye, bar cirosu, fotokopi sayacı",
    "Kasa sayımı ve teslim",
    "Elektrikli cihazlar kapalı, kapı kilitli, alarm kuruldu",
  ],
} as const;
export type ChecklistItem = { label: string; done: boolean; by?: string; at?: string };

type Lists = { opening: string[]; closing: string[] };
/** Ayarlarda kayıtlı liste varsa onu, yoksa varsayılanı döndürür. */
export function checklistOf(value: unknown): Lists {
  const v = (value ?? {}) as Partial<Lists>;
  const ok = (a: unknown): a is string[] => Array.isArray(a) && a.every((x) => typeof x === "string") && a.length > 0;
  return { opening: ok(v.opening) ? v.opening : [...CHECKLISTS.opening], closing: ok(v.closing) ? v.closing : [...CHECKLISTS.closing] };
}
