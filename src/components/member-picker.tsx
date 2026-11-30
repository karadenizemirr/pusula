"use client";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { searchMembers, type MemberHit } from "@/app/(panel)/adisyon/actions";
import { Avatar, Badge } from "@/components/ui";
import { initials } from "@/lib/format";

export function MemberPicker({ name, initial, placeholder = "Ad, üye no ya da telefon", onChange, label }: {
  name: string; initial?: MemberHit | null; placeholder?: string; label: string; onChange?: (m: MemberHit | null) => void;
}) {
  const [m, setM] = useState<MemberHit | null>(initial ?? null);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<MemberHit[]>([]);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    clearTimeout(t.current);
    if (q.trim().length < 2) { setHits([]); return; }
    t.current = setTimeout(async () => setHits(await searchMembers(q)), 250);
  }, [q]);
  const pick = (x: MemberHit | null) => { setM(x); setQ(""); setHits([]); onChange?.(x); };
  return (
    <div className="relative flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold">{label}</span>
      <input type="hidden" name={name} value={m?.id ?? ""} />
      {m ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-[#FAFAF8] p-3">
          <Avatar text={initials(m.full_name)} size={38} />
          <div className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14.5px] font-semibold">{m.full_name}</span><span className="text-[12.5px] text-muted">No {m.member_no}{m.package_name ? ` · ${m.package_name}` : ""}{m.days_left != null ? ` · ${m.days_left} gün` : ""}</span></div>
          <Badge>{m.display_status}</Badge>
          <button type="button" onClick={() => pick(null)} aria-label="Seçimi kaldır" className="rounded-lg p-1.5 text-subtle hover:bg-soft hover:text-ink"><X size={16} /></button>
        </div>
      ) : (
        <label className="relative block">
          <span className="sr-only">{label}</span>
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="h-11 w-full rounded-xl border border-line pl-9 pr-3 text-[14px] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10" />
        </label>
      )}
      {hits.length > 0 && (
        <ul className="absolute inset-x-0 top-[74px] z-10 overflow-hidden rounded-xl border border-line bg-white shadow-pop">
          {hits.map((h) => (
            <li key={h.id}><button type="button" onClick={() => pick(h)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-soft">
              <span className="flex-1 text-[13.5px] font-semibold">{h.full_name}<span className="font-normal text-muted"> · {h.member_no}</span></span><Badge>{h.display_status}</Badge>
            </button></li>
          ))}
        </ul>
      )}
    </div>
  );
}
