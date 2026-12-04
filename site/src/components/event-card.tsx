import { Clock, MapPin } from "lucide-react";
import type { Ev } from "@/lib/data";
import { clock, EVENT_KINDS, fmt } from "@/lib/format";
import { EventRegister } from "./event-register";
import { AddToCalendar } from "./engage";

export function Capacity({ e, light }: { e: Ev; light?: boolean }) {
  if (e.capacity == null) return null;
  const used = e.capacity - (e.left ?? e.capacity);
  const pct = Math.min(100, Math.round((used / e.capacity) * 100));
  return (
    <div className="flex flex-col gap-1.5">
      <div className={`h-1.5 overflow-hidden rounded-full ${light ? "bg-white/15" : "bg-white"}`}><div className={`h-full rounded-full ${pct >= 80 ? "bg-[#E5341E]" : "bg-brand"}`} style={{ width: `${Math.max(pct, 3)}%` }} /></div>
      <span className={`text-[13px] ${light ? "text-white/65" : "text-subtle"}`}>{e.left === 0 ? "Kontenjan doldu" : `${e.left} yer kaldı · ${e.capacity} kişilik`}{pct >= 80 && e.left !== 0 ? " · son yerler" : ""}</span>
    </div>
  );
}

export function EventCard({ e, past }: { e: Ev; past?: boolean }) {
  return (
    <article className={`flex h-full flex-col gap-5 rounded-[28px] bg-paper p-6 sm:flex-row sm:p-8 ${past ? "opacity-75" : ""}`}>
      <div className="flex w-20 shrink-0 flex-col items-center justify-center self-start rounded-2xl bg-white py-3">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-[#E5341E]">{fmt(e.starts_at, { month: "short" })}</span>
        <span className="num text-[30px] leading-none">{fmt(e.starts_at, { day: "numeric" })}</span>
        <span className="mt-1 text-[11.5px] text-subtle">{fmt(e.starts_at, { weekday: "short" })}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <span className="text-[14px] font-semibold text-subtle">{EVENT_KINDS[e.kind] ?? "Etkinlik"}</span>
        <h3 className="text-[21px] font-semibold leading-snug tracking-[-0.02em]">{e.title}</h3>
        {e.description && <p className="line-clamp-3 text-[15px] leading-relaxed text-muted">{e.description}</p>}
        <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] text-muted">
          <span className="flex items-center gap-1.5"><Clock size={15} aria-hidden="true" />{clock(e.starts_at)}{e.ends_at ? `–${clock(e.ends_at)}` : ""}</span>
          <span className="flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{e.location}</span>
        </div>
        {!past && <Capacity e={e} />}
        {!past && (
          <div className="flex flex-wrap items-start gap-2 pt-1">
            {e.registration && <EventRegister id={e.id} full={e.left === 0} />}
            <AddToCalendar e={e} />
          </div>
        )}
      </div>
    </article>
  );
}
