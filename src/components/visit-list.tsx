import { ArrowDownLeft, ArrowUpRight, Inbox } from "lucide-react";
import { time } from "@/lib/format";
import type { Visit } from "@/lib/data";
import { Empty } from "./ui";

export function VisitList({ visits }: { visits: Visit[] }) {
  if (!visits.length) return <Empty icon={Inbox} title="Henüz hareket yok">Giriş-çıkışlar burada anlık görünür.</Empty>;
  return (
    <ul className="-mx-1 flex flex-col">
      {visits.map((v) => {
        const out = !!v.checked_out_at;
        return (
          <li key={v.id} className="flex items-center gap-3 rounded-xl px-1 py-2.5 hover:bg-[#FAFAF8]">
            <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${out ? "bg-soft text-subtle" : "bg-brand-tint text-brand"}`} aria-hidden="true">
              {out ? <ArrowUpRight size={15} /> : <ArrowDownLeft size={15} />}
            </span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[14px] font-semibold">{v.members?.full_name ?? "Tek giriş bileti"}</span>
              <span className="truncate text-[12.5px] text-subtle">{out ? "Çıkış" : "Giriş"} · {v.memberships?.packages?.name ?? "—"} · {v.hall === "odak" ? "Odak Salonu" : "Meydan"}</span>
            </div>
            <span className="tnum text-[13px] font-medium text-muted">{time(out ? v.checked_out_at : v.checked_in_at)}</span>
          </li>
        );
      })}
    </ul>
  );
}
