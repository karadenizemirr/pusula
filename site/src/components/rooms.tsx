"use client";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarCheck2, Check, CheckCircle2, Clock, Loader2, Minus, Plus, Search, Users } from "lucide-react";
import { bookRoomWeb, loadRooms, lookupRoom, type RoomLookup } from "@/app/actions";
import type { SiteRoom, SiteRooms } from "@/lib/data";
import { tl } from "@/lib/format";

const field = "min-h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-4 text-[16px] outline-none focus:border-brand";
const hh = (h: number) => `${String(h).padStart(2, "0")}.00`;
const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dayLabel = (iso: string, today: string) => {
  const diff = Math.round((new Date(`${iso}T12:00:00Z`).getTime() - new Date(`${today}T12:00:00Z`).getTime()) / 864e5);
  const d = new Date(`${iso}T12:00:00Z`);
  return { top: diff === 0 ? "Bugün" : diff === 1 ? "Yarın" : new Intl.DateTimeFormat("tr-TR", { weekday: "short", timeZone: "UTC" }).format(d), bottom: new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" }).format(d) };
};
const longDate = (iso: string) => new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
const isBusy = (r: SiteRoom, h: number) => r.busy.some((b) => h >= b.from && h < b.to);

export function RoomBooking({ initial }: { initial: SiteRooms }) {
  const [data, setData] = useState(initial);
  const [date, setDate] = useState(initial.date);
  const [room, setRoom] = useState(initial.rooms[0]?.code ?? "");
  const [hour, setHour] = useState<number | null>(null);
  const [hours, setHours] = useState(2);
  const [guests, setGuests] = useState(1);
  const [loading, start] = useTransition();
  const [state, action, pending] = useActionState(bookRoomWeb, null);
  const today = data.now.slice(0, 10);
  const nowH = Number(data.now.slice(11, 13));
  const r = data.rooms.find((x) => x.code === room) ?? data.rooms[0];
  const dates = useMemo(() => Array.from({ length: data.days + 1 }, (_, i) => addDays(today, i)), [today, data.days]);
  const hoursList = useMemo(() => Array.from({ length: data.last - data.first }, (_, i) => data.first + i), [data.first, data.last]);
  const past = (h: number) => date === today && h <= nowH;
  const maxLen = useMemo(() => { if (hour == null || !r) return 0; let n = 0; for (let h = hour; h < data.last && n < data.max_hours; h++) { if (isBusy(r, h)) break; n++; } return n; }, [hour, r, data]);
  const len = Math.min(hours, Math.max(1, maxLen));

  const pick = (d: string) => { setDate(d); setHour(null); start(async () => { const x = await loadRooms(d); if (x) setData(x); }); };
  useEffect(() => { if (state?.error?.includes("dolu")) start(async () => { const x = await loadRooms(date); if (x) setData(x); }); }, [state, date]);
  useEffect(() => { setGuests((g) => Math.min(g, r?.capacity ?? 1)); }, [r]);

  if (state?.ok && state.code) return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-[560px] flex-col items-center gap-4 rounded-[28px] bg-paper p-8 text-center sm:p-12">
      <CheckCircle2 size={56} className="text-ok" aria-hidden="true" />
      <h2 className="display text-[32px]">{state.room} senin.</h2>
      <p className="text-[17px] text-muted">{longDate(date)} · {hh(hour ?? 0)}–{hh((hour ?? 0) + len)}</p>
      <div className="flex flex-col items-center gap-1 rounded-2xl bg-white px-8 py-5"><span className="text-[13px] font-bold tracking-[.14em] text-subtle">REZERVASYON KODU</span><span className="display text-[40px] tracking-[.12em] text-brand">{state.code}</span></div>
      <p className="max-w-[420px] text-[15px] text-muted">Ücret <b className="text-ink">{tl(state.price ?? 0)}</b>{state.member_price ? " (üye fiyatı)" : ""}, gelişte kasada ödenir. Gelemeyeceksen aşağıdan kodunla iptal et; oda başkasına açılsın.</p>
      <button onClick={() => location.reload()} className="mt-2 text-[15px] font-semibold text-brand">Yeni rezervasyon</button>
    </motion.div>
  );

  return (
    <div className="flex flex-col gap-10">
      {!data.open && (
        <div className="flex flex-col gap-3 rounded-[28px] bg-night p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-9">
          <div className="flex flex-col gap-2">
            <span className="display text-[26px] sm:text-[32px]">Online oda rezervasyonu açılışla başlıyor.</span>
            <p className="max-w-[560px] text-[16px] text-white/75">{data.opens_on ? `${longDate(data.opens_on)} itibarıyla buradan oda ayırabileceksin.` : "Açılış tarihimiz netleşince buradan oda ayırabileceksin."} Şimdilik odaları ve fiyatları inceleyebilir, ön kayıt bırakabilirsin.</p>
          </div>
          <Link href="/#onkayit" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-white px-6 text-[15px] font-medium text-ink">Ön kayıt ol</Link>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {data.rooms.map((x) => {
          const on = x.code === room; const free = hoursList.filter((h) => !past(h) && !isBusy(x, h)).length;
          return (
            <button key={x.code} onClick={() => { setRoom(x.code); setHour(null); }} aria-pressed={on}
              className={`flex flex-col gap-3 rounded-[24px] border-2 p-5 text-left transition-colors ${on ? "border-brand bg-brand/[0.04]" : "border-line bg-white hover:border-ink/30"}`}>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-3"><span className={`flex size-11 items-center justify-center rounded-xl text-[15px] font-bold ${x.kind === "kapsul" ? "bg-brand text-white" : "bg-night text-accent"}`}>{x.code}</span>
                  <span className="flex flex-col leading-tight"><span className="text-[18px] font-semibold">{x.name}</span><span className="text-[13.5px] text-muted">{x.kind === "kapsul" ? "Kapsül" : "Grup odası"} · {x.capacity} kişi{x.area ? ` · ${String(x.area).replace(".", ",")} m²` : ""}</span></span></span>
                {on && <Check size={20} className="text-brand" aria-hidden="true" />}
              </div>
              <div className="flex items-baseline gap-2"><span className="display text-[28px]">{tl(x.price)}</span><span className="text-[14px] text-muted">/ saat</span>{x.member_price != null && <span className="ml-auto rounded-full bg-[#E8F6EE] px-2.5 py-1 text-[12.5px] font-semibold text-ok">üyeye {tl(x.member_price)}</span>}</div>
              {data.open && <span className="text-[13.5px] text-muted">{longDate(date).split(" ").slice(0, 2).join(" ")}: <b className="text-ink">{free}</b> boş saat</span>}
            </button>
          );
        })}
      </div>

      {data.open && r && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {dates.map((d) => { const l = dayLabel(d, today); const on = d === date; return (
                <button key={d} onClick={() => pick(d)} aria-pressed={on} className={`flex min-w-[68px] flex-col items-center rounded-2xl border-[1.5px] px-3 py-2.5 transition-colors ${on ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-ink"}`}>
                  <span className="text-[13px] font-semibold">{l.top}</span><span className={`text-[12.5px] ${on ? "text-white/80" : "text-subtle"}`}>{l.bottom}</span>
                </button>); })}
            </div>
            <div className={`rounded-[28px] bg-paper p-4 transition-opacity sm:p-6 ${loading ? "opacity-50" : ""}`}>
              <div className="mb-4 flex items-center justify-between"><span className="text-[16px] font-semibold">{r.name} · başlangıç saatini seç</span>{loading && <Loader2 size={18} className="animate-spin text-brand" aria-hidden="true" />}</div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {hoursList.map((h) => { const busy = isBusy(r, h), off = busy || past(h); const inSel = hour != null && h >= hour && h < hour + len; return (
                  <button key={h} disabled={off} onClick={() => setHour(h)} aria-pressed={inSel}
                    className={`flex min-h-12 flex-col items-center justify-center rounded-xl text-[14px] font-semibold transition-colors ${inSel ? "bg-brand text-white" : off ? "bg-white/50 text-subtle line-through" : "bg-white hover:ring-2 hover:ring-brand/40"}`}>
                    {hh(h)}<span className={`text-[10.5px] font-medium ${inSel ? "text-white/75" : "text-subtle"}`}>{busy ? "dolu" : past(h) ? "geçti" : "boş"}</span>
                  </button>); })}
              </div>
              <p className="mt-4 text-[13.5px] text-muted">Oda 09.00–23.00 arası saatlik kiralanır. Online en çok {data.max_hours} saat; daha uzun süre için kasaya sor.</p>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {hour != null ? (
              <motion.form key="f" action={action} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-4 self-start rounded-[24px] bg-paper p-5 sm:p-6">
                <input type="hidden" name="room" value={r.code} /><input type="hidden" name="date" value={date} /><input type="hidden" name="hour" value={hour} /><input type="hidden" name="hours" value={len} /><input type="hidden" name="guests" value={guests} />
                <div aria-hidden="true" className="absolute -left-[9999px]"><input name="website" tabIndex={-1} autoComplete="off" /></div>
                <div className="flex flex-col"><span className="text-[13px] font-bold tracking-[.12em] text-brand">SEÇİMİN</span><span className="display text-[26px]">{r.name}</span><span className="flex items-center gap-1.5 text-[14px] text-muted"><Clock size={14} aria-hidden="true" />{longDate(date)} · {hh(hour)}–{hh(hour + len)}</span></div>
                <div className="grid grid-cols-2 gap-3">
                  <Counter label="Süre" value={len} set={setHours} min={1} max={Math.max(1, maxLen)} suffix="saat" />
                  <Counter label="Kişi" value={guests} set={setGuests} min={1} max={r.capacity} icon />
                </div>
                <input name="name" required minLength={3} placeholder="Ad soyad" aria-label="Ad soyad" autoComplete="name" className={field} />
                <input name="phone" required type="tel" placeholder="Telefon" aria-label="Telefon" autoComplete="tel" className={field} />
                <label className="flex items-start gap-2.5 text-[13.5px] text-muted"><input type="checkbox" name="kvkk" required className="mt-0.5 size-[18px] accent-brand" /><span><Link href="/kvkk" target="_blank" className="font-semibold text-brand">KVKK metnini</Link> okudum, rezervasyonum için aranmayı kabul ediyorum.</span></label>
                <div className="flex items-baseline justify-between border-t border-line pt-3"><span className="text-[14px] text-muted">{len} saat × {tl(r.price)}</span><span className="display text-[26px]">{tl(r.price * len)}</span></div>
                {r.member_price != null && <p className="-mt-2 text-[12.5px] text-subtle">Üyeysen {tl(r.member_price * len)}; telefonunla otomatik uygulanır. Ödeme gelişte kasada.</p>}
                {state?.error && <p role="alert" className="text-[14px] font-semibold text-bad">{state.error}</p>}
                <button disabled={pending} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand text-[16px] font-medium text-white hover:bg-brand-dark disabled:opacity-70">{pending && <Loader2 size={17} className="animate-spin" aria-hidden="true" />}<CalendarCheck2 size={18} aria-hidden="true" />Odayı ayır</button>
              </motion.form>
            ) : (
              <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center gap-2 self-start rounded-[24px] border-2 border-dashed border-line p-8 text-center text-[15px] text-muted">
                <Clock size={28} className="text-subtle" aria-hidden="true" />Soldan boş bir saat seç; süreyi ve kişi sayısını burada ayarlarsın.
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

function Counter({ label, value, set, min, max, suffix, icon }: { label: string; value: number; set: (n: number) => void; min: number; max: number; suffix?: string; icon?: boolean }) {
  const b = "flex size-10 items-center justify-center rounded-lg text-ink hover:bg-paper disabled:opacity-30";
  return (
    <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold">{label}</span>
      <div className="flex h-12 items-center rounded-xl border-[1.5px] border-line bg-white px-1">
        <button type="button" className={b} onClick={() => set(Math.max(min, value - 1))} disabled={value <= min} aria-label={`${label} azalt`}><Minus size={16} /></button>
        <span className="flex flex-1 items-center justify-center gap-1 text-[16px] font-semibold tnum">{icon && <Users size={15} className="text-subtle" aria-hidden="true" />}{value}{suffix && <span className="text-[13px] font-normal text-subtle">{suffix}</span>}</span>
        <button type="button" className={b} onClick={() => set(Math.min(max, value + 1))} disabled={value >= max} aria-label={`${label} artır`}><Plus size={16} /></button>
      </div>
    </div>
  );
}

export function RoomLookupBox() {
  const [code, setCode] = useState(""), [phone, setPhone] = useState("");
  const [res, setRes] = useState<RoomLookup | { error: string } | null>(null);
  const [pending, start] = useTransition();
  const go = (cancel: boolean) => start(async () => setRes(await lookupRoom(code, phone, cancel)));
  const ST: Record<string, string> = { booked: "Seni bekliyor", arrived: "Geldin", no_show: "Gelinmedi", cancelled: "İptal edildi" };
  return (
    <div className="flex flex-col gap-4 rounded-[28px] bg-paper p-6 sm:p-8">
      <h3 className="text-[20px] font-semibold">Rezervasyonunu bul ya da iptal et</h3>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Kod (ör. A1B2C3)" aria-label="Rezervasyon kodu" className={field} maxLength={6} />
        <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" placeholder="Telefon" aria-label="Telefon" className={field} />
        <button onClick={() => go(false)} disabled={pending || code.length < 6 || phone.length < 10} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-medium text-white disabled:opacity-50"><Search size={16} aria-hidden="true" />Bul</button>
      </div>
      {res && ("error" in res ? <p role="alert" className="text-[14px] font-semibold text-bad">{res.error}</p> : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4">
          <div className="flex flex-col"><span className="font-semibold">{res.room} · {longDate(res.date)}</span><span className="text-[14px] text-muted">{res.from.replace(":", ".")}–{res.to.replace(":", ".")} · {tl(res.price)} · {ST[res.status] ?? res.status}</span></div>
          {res.status === "booked" && <button onClick={() => go(true)} disabled={pending} className="min-h-10 rounded-full border border-bad px-4 text-[14px] font-semibold text-bad hover:bg-bad hover:text-white">İptal et</button>}
        </div>
      ))}
    </div>
  );
}
