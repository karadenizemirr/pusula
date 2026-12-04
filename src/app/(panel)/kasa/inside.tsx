"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search, Users } from "lucide-react";
import { scan } from "./actions";
import type { Inside } from "@/lib/data";
import { MemberLink } from "@/components/quick";
import { useToast } from "@/components/overlay";
import { Avatar, Empty } from "@/components/ui";
import { initials, time } from "@/lib/format";
import { norm } from "@/components/nav";

/** İçeridekiler: ara, tek dokunuşla çıkış yap */
export function InsideList({ rows }: { rows: Inside[] }) {
  const [q, setQ] = useState("");
  const [hall, setHall] = useState<"" | "odak" | "meydan">("");
  const [busy, setBusy] = useState<string | null>(null);
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const list = useMemo(() => rows.filter((r) => !gone.has(r.id) && (!hall || r.hall === hall) && (!q || norm(`${r.member?.full_name ?? "bilet"} ${r.member?.member_no ?? r.ticket ?? ""}`).includes(norm(q)))), [rows, q, hall, gone]);
  const out = (r: Inside) => {
    const code = r.member ? String(r.member.member_no) : r.ticket;
    if (!code) return;
    setBusy(r.id);
    start(async () => {
      const res = await scan(code, r.hall as "odak" | "meydan");
      setBusy(null);
      if (res.result === "checked_out") { setGone((g) => new Set(g).add(r.id)); toast({ tone: "ok", text: `${r.member?.full_name ?? "Bilet"} çıkış yaptı${res.minutes != null ? ` · ${Math.floor(res.minutes / 60)} sa ${res.minutes % 60} dk` : ""}.` }); router.refresh(); }
      else toast({ tone: "error", text: res.result === "error" ? res.message : res.result === "denied" ? res.detail : "Çıkış yapılamadı." });
    });
  };
  const mins = (iso: string) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 6e4));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">İçeride ara</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="İçeride ara" className="h-11 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-[14px] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10" />
        </label>
        <div role="radiogroup" aria-label="Salon" className="inline-flex rounded-xl border border-line bg-white p-1">
          {([["", "Tümü"], ["odak", "Odak"], ["meydan", "Meydan"]] as const).map(([k, l]) => (
            <button key={k} role="radio" aria-checked={hall === k} onClick={() => setHall(k)} className={`min-h-9 rounded-lg px-3 text-[13px] font-semibold ${hall === k ? "bg-night text-white" : "text-muted"}`}>{l}</button>
          ))}
        </div>
      </div>
      {list.length === 0 ? <Empty icon={Users} title={rows.length ? "Eşleşen yok" : "İçeride kimse yok"} /> : (
        <ul className="flex max-h-[520px] flex-col divide-y divide-soft overflow-y-auto">
          {list.map((r) => {
            const m = mins(r.checked_in_at);
            return (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <Avatar text={r.member ? initials(r.member.full_name) : "TG"} size={38} tone={r.member ? "blue" : "gray"} />
                <div className="flex min-w-0 flex-1 flex-col">
                  {r.member ? <MemberLink id={r.member.id} className="truncate text-[14.5px] font-semibold hover:text-brand">{r.member.full_name}</MemberLink> : <span className="text-[14.5px] font-semibold">Tek giriş bileti</span>}
                  <span className="tnum truncate text-[12.5px] text-subtle">{r.hall === "odak" ? "Odak" : "Meydan"} · {time(r.checked_in_at)}&apos;den beri · {Math.floor(m / 60)} sa {m % 60} dk</span>
                </div>
                <button onClick={() => out(r)} disabled={busy === r.id} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 text-[13.5px] font-semibold hover:bg-soft active:scale-[.97] disabled:opacity-50">
                  <ArrowUpRight size={16} aria-hidden="true" />{busy === r.id ? "…" : "Çıkış"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
