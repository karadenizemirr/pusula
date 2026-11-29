"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { scan, sellSingleEntry, type ScanResult } from "./actions";
import { Button, inputCls } from "@/components/ui";

export function KasaClient() {
  const [code, setCode] = useState("");
  const [hall, setHall] = useState<"odak" | "meydan">("odak");
  const [res, setRes] = useState<ScanResult | null>(null);
  const [ticket, setTicket] = useState<{ qr: string; code: string } | null>(null);
  const [sellMsg, setSellMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = code;
    setCode("");
    start(async () => { setRes(await scan(c, hall)); inputRef.current?.focus(); });
  };

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-col items-center gap-4 rounded-2xl bg-night p-8 text-center">
        <div className="font-display text-[22px] font-bold text-white">QR kodu okutun</div>
        <p className="max-w-sm text-[15px] text-[#B9BCC8]">Okuyucu klavye gibi çalışır: kod bu kutuya yazılır ve Enter ile gönderilir. Giriş ya da çıkış otomatik algılanır.</p>
        <div role="radiogroup" aria-label="Salon" className="flex gap-2">
          {(["odak", "meydan"] as const).map((h) => (
            <button type="button" key={h} role="radio" aria-checked={hall === h} onClick={() => setHall(h)}
              className={`min-h-10 rounded-full px-4 text-sm font-semibold ${hall === h ? "bg-accent text-night" : "bg-[#1C1F2E] text-[#B9BCC8]"}`}>
              {h === "odak" ? "Odak Salonu" : "Meydan"}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor="kod">QR, üye no ya da telefon</label>
        <input id="kod" ref={inputRef} autoFocus value={code} onChange={(e) => setCode(e.target.value)} placeholder="QR, üye no ya da telefon"
          className="min-h-12 w-full max-w-sm rounded-[10px] bg-[#1C1F2E] px-4 text-white outline-none placeholder:text-[#7D8091] focus:ring-2 focus:ring-accent" />
        <Button variant="primary" disabled={pending}>{pending ? "Kontrol ediliyor…" : "Gönder"}</Button>
      </form>

      {res && <ResultCard res={res} />}

      <form action={(fd) => start(async () => { setSellMsg(null); const r = await sellSingleEntry(fd); if (r.ok) setTicket(r); else setSellMsg(r.message); })}
        className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-[17px] font-bold">Tek giriş sat · 200 ₺</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">Ödeme
            <select name="payment" className={inputCls}><option value="card">Kredi kartı</option><option value="cash">Nakit</option></select></label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">POS fiş no
            <input name="pos" className={inputCls} placeholder="Örn. 4472" /></label>
        </div>
        {sellMsg && <p role="alert" className="text-sm text-[#9B2C1F]">{sellMsg}</p>}
        <Button disabled={pending}>Bileti oluştur</Button>
        {ticket && (
          <div className="flex items-center gap-4 rounded-xl bg-paper p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ticket.qr} alt="Tek giriş QR kodu" width={120} height={120} />
            <div className="text-sm">Bilet hazır. Fişe bastırın ya da hemen okutun.<br /><span className="font-mono text-muted">{ticket.code}</span></div>
          </div>
        )}
      </form>
    </div>
  );
}

function ResultCard({ res }: { res: ScanResult }) {
  if (res.result === "error") return <p role="alert" className="rounded-xl bg-[#FDE7E4] p-4 text-[#9B2C1F]">{res.message}</p>;
  if (res.result === "not_found") return <p role="alert" className="rounded-xl border-2 border-[#E7A69C] bg-white p-4 font-semibold">Kayıt bulunamadı. Üye no ya da telefonla tekrar deneyin.</p>;
  const ok = res.result !== "denied";
  return (
    <div role="status" className={`flex flex-wrap items-center gap-4 rounded-2xl border-2 bg-white p-5 ${ok ? "border-brand" : "border-[#E7A69C]"}`}>
      <div className="flex flex-1 flex-col gap-1">
        <span className="text-lg font-bold">{res.member_id ? <Link href={`/uyeler/${res.member_id}`}>{res.name}</Link> : res.name}</span>
        <span className="text-sm text-muted">
          {res.result === "checked_in" && (res.days_left != null ? `${res.days_left} gün kaldı` : res.detail)}
          {res.result === "checked_out" && (res.minutes != null ? `${Math.floor(res.minutes / 60)} sa ${res.minutes % 60} dk çalıştı` : res.detail)}
          {res.result === "denied" && res.detail}
        </span>
      </div>
      <span className={`font-display text-[22px] font-bold ${ok ? "text-brand" : "text-[#9B2C1F]"}`}>
        {res.result === "checked_in" ? "GİRİŞ" : res.result === "checked_out" ? "ÇIKIŞ" : "GİRİŞ YOK"}
      </span>
      {res.result === "denied" && res.member_id && (
        <Link href={`/paket-sat?uye=${res.member_id}`} className="rounded-[10px] bg-brand px-4 py-2.5 font-semibold text-white">Paket yenile</Link>
      )}
    </div>
  );
}
