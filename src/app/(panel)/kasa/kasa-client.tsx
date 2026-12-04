"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { endFreezeNow, scan, sellSingleEntry, type ScanResult } from "./actions";
import { ArrowDownLeft, ArrowUpRight, Ban, QrCode, SearchX, Ticket } from "lucide-react";
import { Alert, Avatar, Button, Field, inputCls } from "@/components/ui";
import { initials } from "@/lib/format";
import { MemberLink } from "@/components/quick";

export function KasaClient() {
  const [code, setCode] = useState("");
  const [hall, setHall] = useState<"odak" | "meydan">("odak");
  const [res, setRes] = useState<ScanResult | null>(null);
  const [lastCode, setLastCode] = useState("");
  const [ticket, setTicket] = useState<{ qr: string; code: string } | null>(null);
  const [sellMsg, setSellMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pay, setPay] = useState<"card" | "cash">("card");
  // Sonuç 8 sn sonra kaybolur; okuyucu odağı hep kod kutusunda kalır (başka bir alana yazılmıyorsa)
  useEffect(() => { if (!res) return; const t = setTimeout(() => setRes(null), 8000); return () => clearTimeout(t); }, [res]);
  useEffect(() => {
    const back = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, select, textarea, [role=dialog], a")) return;
      setTimeout(() => { if (!document.querySelector("[role=dialog]")) inputRef.current?.focus(); }, 0);
    };
    document.addEventListener("click", back);
    return () => document.removeEventListener("click", back);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code;
    setCode("");
    setLastCode(c);
    start(async () => { setRes(await scan(c, hall)); inputRef.current?.focus(); });
  };

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="relative flex flex-col items-center gap-5 overflow-hidden rounded-2xl bg-night px-6 py-9 text-center shadow-card">
        <svg viewBox="0 0 54 52" className="pointer-events-none absolute -right-16 -top-10 size-56 text-white/[0.04]" aria-hidden="true"><polygon fill="currentColor" points="27,0 54,52 36,52 27,32 18,52 0,52" /></svg>
        <span className="flex size-14 items-center justify-center rounded-2xl bg-white/[0.06] text-accent"><QrCode size={28} aria-hidden="true" /></span>
        <div className="flex flex-col gap-1.5">
          <div className="text-[20px] font-semibold text-white">QR kodu okutun</div>
          <p className="max-w-sm text-[13.5px] text-[#A9ACBA]">Okuyucu kodu bu kutuya yazar ve gönderir. Giriş ya da çıkış otomatik algılanır.</p>
        </div>
        <div role="radiogroup" aria-label="Salon" className="inline-flex rounded-xl bg-white/[0.06] p-1">
          {(["odak", "meydan"] as const).map((h) => (
            <button type="button" key={h} role="radio" aria-checked={hall === h} onClick={() => setHall(h)}
              className={`min-h-11 rounded-lg px-5 text-[14px] font-semibold transition ${hall === h ? "bg-accent text-night" : "text-[#A9ACBA] hover:text-white"}`}>
              {h === "odak" ? "Odak Salonu" : "Meydan"}
            </button>
          ))}
        </div>
        <div className="flex w-full max-w-md gap-2">
          <label className="sr-only" htmlFor="kod">QR, üye no ya da telefon</label>
          <input id="kod" ref={inputRef} autoFocus value={code} onChange={(e) => setCode(e.target.value)} placeholder="QR, üye no ya da telefon"
            className="h-14 flex-1 rounded-xl border border-white/10 bg-white/[0.06] px-4 text-[17px] text-white outline-none placeholder:text-[#6E7183] focus:border-accent focus:ring-4 focus:ring-accent/15" />
          <Button variant="primary" disabled={pending} className="h-14 px-6 text-[15px]">{pending ? "…" : "Gönder"}</Button>
        </div>
      </form>

      {res && <ResultCard res={res} onUnfreeze={res.result === "denied" && res.freeze_id ? () => start(async () => setRes(await endFreezeNow(res.freeze_id!, lastCode, hall))) : undefined} />}

      <form action={(fd) => start(async () => { setSellMsg(null); const r = await sellSingleEntry(fd); if (r.ok) setTicket(r); else setSellMsg(r.message); })}
        id="tek-giris" className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border border-line bg-white p-5 shadow-card">
        <div className="flex items-center gap-2.5"><span className="flex size-8 items-center justify-center rounded-lg bg-[#FFF6CC] text-[#7A5D00]"><Ticket size={16} aria-hidden="true" /></span>
          <div><h2 className="text-[15px] font-semibold">Tek giriş sat</h2><p className="text-[13px] text-subtle">200 ₺ · kapanışa kadar, bir ikram dahil</p></div></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 text-[13px] font-semibold">Ödeme
            <input type="hidden" name="payment" value={pay} />
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-soft p-1">
              {([["card", "Kart"], ["cash", "Nakit"]] as const).map(([k, l]) => <button type="button" key={k} onClick={() => setPay(k)} aria-pressed={pay === k} className={`min-h-10 rounded-lg text-[14px] font-semibold ${pay === k ? "bg-white text-ink shadow-card" : "text-muted"}`}>{l}</button>)}
            </div>
          </div>
          {pay === "card" ? <Field label="POS fiş no"><input name="pos" inputMode="numeric" className={inputCls} placeholder="Örn. 4472" /></Field> : <span />}
        </div>
        {sellMsg && <Alert tone="error">{sellMsg}</Alert>}
        <div><Button variant="dark" icon={Ticket} disabled={pending} className="min-h-12 px-5">Bileti oluştur</Button></div>
        {ticket && (
          <div className="flex items-center gap-4 rounded-xl border border-dashed border-line bg-[#FAFAF8] p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ticket.qr} alt="Tek giriş QR kodu" width={112} height={112} className="rounded-lg bg-white p-1.5" />
            <div className="flex flex-col gap-1 text-[13.5px]"><b>Bilet hazır</b><span className="text-muted">Fişe bastırın ya da hemen okutun.</span><span className="font-mono text-[12px] text-subtle">{ticket.code}</span></div>
          </div>
        )}
      </form>
    </div>
  );
}

function ResultCard({ res, onUnfreeze }: { res: ScanResult; onUnfreeze?: () => void }) {
  if (res.result === "error") return <Alert tone="error">{res.message}</Alert>;
  if (res.result === "not_found") return (
    <div role="alert" className="fade-in flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-card">
      <span className="flex size-11 items-center justify-center rounded-xl bg-soft text-muted"><SearchX size={20} aria-hidden="true" /></span>
      <div><b className="text-[15px]">Kayıt bulunamadı</b><p className="text-[13px] text-subtle">Üye no ya da telefonla tekrar deneyin.</p></div>
    </div>);
  const ok = res.result !== "denied";
  const Icon = res.result === "checked_in" ? ArrowDownLeft : res.result === "checked_out" ? ArrowUpRight : Ban;
  const tone = res.result === "checked_in" ? "border-brand/40 bg-brand-tint/40" : res.result === "checked_out" ? "border-line bg-white" : "border-[#F3C7C0] bg-bad-tint/50";
  return (
    <div role="status" className={`fade-in flex flex-wrap items-center gap-4 rounded-2xl border p-5 shadow-card ${tone}`}>
      <Avatar text={initials(res.name)} size={48} tone={ok ? "blue" : "red"} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[17px] font-semibold">{res.member_id ? <MemberLink id={res.member_id} className="hover:text-brand">{res.name}</MemberLink> : res.name}</span>
        <span className="text-[13.5px] text-muted">
          {res.result === "checked_in" && (res.days_left != null ? `Üyeliğin bitmesine ${res.days_left} gün` : res.detail)}
          {res.result === "checked_out" && (res.minutes != null ? `Bugün ${Math.floor(res.minutes / 60)} sa ${res.minutes % 60} dk çalıştı` : res.detail)}
          {res.result === "denied" && res.detail}
        </span>
      </div>
      <span className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[14px] font-bold ${res.result === "checked_in" ? "bg-brand text-white" : res.result === "checked_out" ? "bg-night text-white" : "bg-bad text-white"}`}>
        <Icon size={16} aria-hidden="true" />{res.result === "checked_in" ? "GİRİŞ" : res.result === "checked_out" ? "ÇIKIŞ" : "GİRİŞ YOK"}
      </span>
      {res.result === "checked_in" && res.warning && (
        <p role="alert" className="basis-full rounded-xl bg-warn-tint px-3.5 py-2.5 text-[13px] font-semibold text-warn">Uyarı: {res.warning}</p>
      )}
      {onUnfreeze && (
        <button onClick={onUnfreeze} className="inline-flex h-10 items-center rounded-xl border border-line bg-white px-4 text-[14px] font-semibold hover:bg-soft">Dondurmayı bitir ve giriş yap</button>
      )}
      {res.result === "denied" && res.member_id && !onUnfreeze && (
        <Link href={`/paket-sat?uye=${res.member_id}`} className="inline-flex h-10 items-center rounded-xl bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-dark">Paket yenile</Link>
      )}
    </div>
  );
}
