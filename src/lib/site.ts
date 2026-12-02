import "server-only";
export const SITE_URL = process.env.SITE_URL || "https://pusula-site-tawny.vercel.app";
// Panelde içerik değişince sitenin önbelleğini hemen tazeler.
export async function revalidateSite() {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) return false;
  try {
    const r = await fetch(`${SITE_URL}/api/revalidate`, { method: "POST", headers: { "x-revalidate-secret": secret }, cache: "no-store" });
    return r.ok;
  } catch { return false; }
}
export const slugify = (s: string) => s.toLocaleLowerCase("tr").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ç/g, "c").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
