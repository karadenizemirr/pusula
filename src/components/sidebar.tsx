"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const I = (d: string) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const NAV = [
  { href: "/", label: "Bugün", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" },
  { href: "/kasa", label: "Kasa", icon: "M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2M8 9h3v3H8zM13 13h3v3h-3zM13 9h3M8 15h2" },
  { href: "/uyeler", label: "Üyeler", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6" },
  { href: "/rezervasyonlar", label: "Rezervasyonlar", icon: "M4 6h16v14H4zM4 10h16M9 3v4M15 3v4" },
  { href: "/dolaplar", label: "Dolaplar", icon: "M5 3h14v18H5zM12 3v18M9 11v2M15 11v2" },
  { href: "/kontrol", label: "Kontrol listesi", icon: "M9 11l3 3 8-8M20 12v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h11" },
  { href: "/paketler", label: "Paketler", icon: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5" },
  { href: "/raporlar", label: "Raporlar", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { href: "/ayarlar", label: "Ayarlar", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4" },
];

export function Sidebar({ name, role }: { name: string; role: string }) {
  const path = usePathname();
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h) || (h === "/kasa" && path.startsWith("/paket-sat")));
  return (
    <nav aria-label="Ana menü" className="flex w-full flex-col gap-7 bg-night px-4 pb-5 pt-7 lg:min-h-screen lg:w-62 lg:shrink-0">
      <Image src="/logo-beyaz.svg" alt="Pusula" width={132} height={31} className="ml-2.5" priority />
      <div className="flex flex-col gap-1">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n.href) ? "page" : undefined}
            className={`flex items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-[15px] ${active(n.href) ? "bg-brand font-semibold text-white" : "font-medium text-[#B9BCC8] hover:text-white"}`}>
            {I(n.icon)}<span>{n.label}</span>
          </Link>
        ))}
      </div>
      <form action="/auth/cikis" method="post" className="mt-auto flex items-center gap-2.5 border-t border-[#2A2D3C] px-2.5 pt-3">
        <div className="flex size-9 items-center justify-center rounded-full bg-accent text-sm font-bold text-night">
          {name.split(" ").map((s) => s[0]).slice(0, 2).join("")}
        </div>
        <div className="flex flex-1 flex-col">
          <span className="text-sm font-semibold text-white">{name}</span>
          <span className="text-xs text-[#B9BCC8]">{role === "admin" ? "Yönetici" : "Personel"}</span>
        </div>
        <button className="text-xs text-[#B9BCC8] hover:text-white">Çıkış</button>
      </form>
    </nav>
  );
}
