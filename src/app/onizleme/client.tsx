"use client";
import { useEffect } from "react";
import { useQuick, MemberLink } from "@/components/quick";
import { Badge, Card, CardTitle, PageHeader, Stat } from "@/components/ui";
import { DoorOpen, Users, Wallet } from "lucide-react";

export function Opener({ ac }: { ac?: string }) {
  const q = useQuick();
  useEffect(() => {
    const t = setTimeout(() => {
      if (ac === "palette") q.palette(); else if (ac === "actions") q.actions(); else if (ac === "new") q.newMember();
      else if (ac === "sell") q.sell("m1"); else if (ac === "member") q.member("m1"); else if (ac === "expense") q.expense();
    }, 300);
    return () => clearTimeout(t);
  }, [ac, q]);
  return null;
}

export function PreviewBody() {
  return (
    <>
      <PageHeader title="İyi akşamlar, Emirhan" sub="Cuma, 4 Aralık 2026" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Şu an içeride" value="31 / 72" icon={Users} />
        <Stat label="Bugünkü giriş" value={58} icon={DoorOpen} sub="dün bu saate göre +6" />
        <Stat label="Bugünkü satış" value="14.600 ₺" icon={Wallet} tone="ok" sub="3 paket · adisyon 1.400 ₺" />
        <Stat label="Aktif üye" value={42} icon={Users} tone="violet" sub="3 gün içinde bitecek: 2" />
      </div>
      <Card>
        <CardTitle sub="Ada tıklayınca üye çekmecesi açılır">Son girişler</CardTitle>
        <ul className="flex flex-col divide-y divide-soft">
          {[["m1", "Elif Yıldız", "Aktif"], ["m2", "Emre Kaya", "Bitiyor"], ["m3", "Zeynep Arslan", "Aktif"]].map(([id, n, s]) => (
            <li key={id} className="flex items-center justify-between py-3"><MemberLink id={id} className="text-[14.5px] font-semibold hover:text-brand">{n}</MemberLink><Badge>{s}</Badge></li>
          ))}
        </ul>
      </Card>
    </>
  );
}
