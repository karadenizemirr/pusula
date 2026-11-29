import { time } from "@/lib/format";
import type { Visit } from "@/lib/data";

export function VisitList({ visits }: { visits: Visit[] }) {
  if (!visits.length) return <p className="text-sm text-muted">Bugün henüz hareket yok.</p>;
  return (
    <ul>
      {visits.map((v) => {
        const out = !!v.checked_out_at;
        return (
          <li key={v.id} className="flex items-center gap-3 border-b border-soft py-2.5 last:border-0">
            <span className="w-11 text-[13.5px] text-muted">{time(out ? v.checked_out_at : v.checked_in_at)}</span>
            <span className={`size-2 rounded-full ${out ? "bg-[#B9BCC8]" : "bg-brand"}`} aria-hidden="true" />
            <span className="flex-1 text-[14.5px] font-semibold">{v.members?.full_name ?? "Tek giriş"}</span>
            <span className="text-[13.5px] text-muted">
              {out ? "Çıkış" : "Giriş"} · {v.memberships?.packages?.name ?? ""} · {v.hall === "odak" ? "Odak" : "Meydan"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
