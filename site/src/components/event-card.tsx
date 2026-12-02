import { Clock, MapPin, Users } from "lucide-react";
import type { Ev } from "@/lib/data";
import { clock, EVENT_KINDS, fmt } from "@/lib/format";
import { EventRegister } from "./event-register";

export function EventCard({ e, dark }: { e: Ev; dark?: boolean }) {
  return (
    <article className={`group flex h-full flex-col gap-5 rounded-3xl p-6 transition-transform duration-300 hover:-translate-y-1 sm:flex-row sm:p-7 ${dark ? "bg-white/[0.06] text-white" : "bg-white"}`}>
      <div className={`flex w-20 shrink-0 flex-col items-center justify-center self-start rounded-2xl py-3 ${dark ? "bg-accent text-night" : "bg-brand text-white"}`}>
        <span className="text-[12px] font-bold uppercase tracking-wider">{fmt(e.starts_at, { month: "short" })}</span>
        <span className="display text-[32px] leading-none">{fmt(e.starts_at, { day: "numeric" })}</span>
        <span className="mt-1 text-[11.5px] font-semibold opacity-80">{fmt(e.starts_at, { weekday: "short" })}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <span className={`text-[12px] font-bold tracking-[.14em] ${dark ? "text-accent" : "text-brand"}`}>{(EVENT_KINDS[e.kind] ?? "Etkinlik").toLocaleUpperCase("tr")}</span>
        <h3 className="text-[20px] font-bold leading-snug">{e.title}</h3>
        {e.description && <p className={`line-clamp-3 text-[15px] leading-relaxed ${dark ? "text-white/70" : "text-muted"}`}>{e.description}</p>}
        <div className={`flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] font-medium ${dark ? "text-white/70" : "text-muted"}`}>
          <span className="flex items-center gap-1.5"><Clock size={15} aria-hidden="true" />{clock(e.starts_at)}{e.ends_at ? `–${clock(e.ends_at)}` : ""}</span>
          <span className="flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{e.location}</span>
          {e.left != null && <span className="flex items-center gap-1.5"><Users size={15} aria-hidden="true" />{e.left > 0 ? `${e.left} yer kaldı` : "Dolu"}</span>}
        </div>
        {e.registration && <div className="pt-1"><EventRegister id={e.id} full={e.left === 0} /></div>}
      </div>
    </article>
  );
}
