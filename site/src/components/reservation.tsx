"use client";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarCheck2, CheckCircle2, Clock, Loader2, MapPin, Search, Ticket } from "lucide-react";
import { loadSeatMap, lookupReservation, reserveSeat, type SeatMap } from "@/app/actions";

type Seat = SeatMap["seats"][number];
const field = "min-h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-4 text-[16px] outline-none focus:border-brand";
const W = 12.5, D = 33.5, X0 = 13.4;
// Plan (x: cepheden derinlik, y: sağ duvardan) → ekran (yukarısı arka duvar, aşağısı giriş)
const sx = (y: number) => W - y;
const sy = (x: number) => D - x;
const box = (x0: number, x1: number, y0: number, y1: number) => ({ x: sx(y1), y: sy(x1), width: y1 - y0, height: x1 - x0 });

const dayLabel = (iso: string, today: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  const t = new Date(`${today}T12:00:00Z`);
  const diff = Math.round((d.getTime() - t.getTime()) / 864e5);
  const wd = new Intl.DateTimeFormat("tr-TR", { weekday: "short", timeZone: "UTC" }).format(d);
  const dm = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" }).format(d);
  return { top: diff === 0 ? "Bugün" : diff === 1 ? "Yarın" : wd, bottom: dm };
};
const longDate = (iso: string) => new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

const FILTERS = [
  { key: "all", label: "Tümü" },
  { key: "odak", label: "Odak (sessiz)" },
  { key: "meydan", label: "Meydan" },
  { key: "duvar", label: "Duvar kenarı" },
  { key: "kapidan_uzak", label: "Kapıdan uzak" },
] as const;
type FKey = (typeof FILTERS)[number]["key"];
const match = (s: Seat, f: FKey) => f === "all" || s.zone === f || s.tags.includes(f);

export function Reservation({ initial, whatsapp }: { initial: SeatMap; whatsapp: string }) {
  const [map, setMap] = useState(initial);
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState("");
  const [filter, setFilter] = useState<FKey>("all");
  const [sel, setSel] = useState<string | null>(null);
  const [loading, start] = useTransition();
  const [state, action, pending] = useActionState(reserveSeat, null);
  const today = map.now.slice(0, 10);

  const slots = useMemo(() => {
    const out: string[] = [];
    const nowMin = date === today ? toMin(map.now.slice(11, 16)) : -1;
    for (let m = toMin(map.first); m <= toMin(map.last); m += map.step || 30) if (m + map.grace > nowMin) out.push(fromMin(m));
    return out;
  }, [map, date, today]);
  useEffect(() => { if (time && !slots.includes(time)) setTime(""); }, [slots, time]);

  const pick = (d: string) => {
    setDate(d); setSel(null);
    start(async () => { const r = await loadSeatMap(d); if (!("error" in r)) setMap(r); });
  };
  useEffect(() => {
    if (state?.ok || state?.error?.includes("doldu")) start(async () => { const r = await loadSeatMap(date); if (!("error" in r)) setMap(r); });
  }, [state, date]);

  const seat = map.seats.find((s) => s.code === sel) || null;
  const free = map.seats.filter((s) => s.free).length;
  const freeOdak = map.seats.filter((s) => s.free && s.zone === "odak").length;

  if (state?.ok && state.code) return <Confirmation s={state} onNew={() => location.reload()} />;

  return (
    <div className="flex flex-col gap-16">
      {!map.open && (
        <div className="flex flex-col gap-3 rounded-[28px] bg-night p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-9">
          <div className="flex flex-col gap-2">
            <span className="display text-[24px] sm:text-[28px]">Rezervasyon açılışla birlikte başlıyor.</span>
            <p className="max-w-[560px] text-[16px] text-white/75">{map.opens_on ? `${longDate(map.opens_on)} itibarıyla masa ayırabileceksin.` : "Açılış tarihimiz netleşince buradan masa ayırabileceksin."} Şimdilik planı inceleyebilir, ön kayıt bırakarak ilk haberi alabilirsin.</p>
          </div>
          <Link href="/#onkayit" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-accent px-6 text-[15px] font-semibold text-night">Ön kayıt ol</Link>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        {/* 1-2: gün + saat + filtre */}
        <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1">
          {map.open && (
            <>
              <Step n={1} title="Gün">
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {map.dates.map((d) => {
                    const l = dayLabel(d, today); const on = d === date;
                    return (
                      <button key={d} onClick={() => pick(d)} aria-pressed={on} className={`flex min-w-[68px] flex-col items-center rounded-2xl border-[1.5px] px-3 py-2.5 transition-colors ${on ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-ink"}`}>
                        <span className="text-[13px] font-semibold">{l.top}</span><span className={`text-[12.5px] ${on ? "text-white/80" : "text-subtle"}`}>{l.bottom}</span>
                      </button>
                    );
                  })}
                </div>
              </Step>
              <Step n={2} title="Geliş saatin">
                {slots.length ? (
                  <select value={time} onChange={(e) => setTime(e.target.value)} className={field} aria-label="Geliş saati">
                    <option value="">Saat seç</option>
                    {slots.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                ) : <p className="text-[15px] text-muted">Bugün için saat kalmadı, yarını seç.</p>}
                <p className="text-[13.5px] leading-relaxed text-muted">Masan gün boyu senin. Ama geliş saatinden <b>{map.grace} dakika</b> sonra hâlâ gelmediysen masa başkasına açılır.</p>
              </Step>
            </>
          )}
          <Step n={map.open ? 3 : undefined} title={map.open ? "Masanı seç" : "Salon planı"}>
            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button key={f.key} onClick={() => setFilter(f.key)} aria-pressed={filter === f.key} className={`min-h-9 rounded-full px-3.5 text-[13.5px] font-semibold transition-colors ${filter === f.key ? "bg-night text-white" : "bg-paper hover:bg-line"}`}>{f.label}</button>
              ))}
            </div>
            {map.open && <p className="text-[14px] text-muted">{longDate(date)}: <b className="text-ink">{free}</b> boş masa ({freeOdak} Odak).</p>}
          </Step>
        </div>

        {/* harita */}
        <div className="relative rounded-[28px] border-[1.5px] border-line bg-white p-3 sm:p-5 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Legend />
          <div className={`transition-opacity ${loading ? "opacity-50" : ""}`}>
            <PlanSvg seats={map.seats} filter={filter} sel={sel} interactive={map.open} onPick={(c) => setSel(c === sel ? null : c)} />
          </div>
          {loading && <Loader2 className="absolute right-6 top-6 animate-spin text-brand" aria-hidden="true" />}
        </div>

        {/* 4: bilgiler */}
        {map.open && (
          <div className="lg:col-start-2 lg:row-start-2">
            <AnimatePresence mode="wait">
              {seat ? (
                <motion.form key="f" action={action} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-3 rounded-[24px] bg-paper p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                      <span className="text-[13px] font-bold tracking-[.12em] text-brand">SEÇTİĞİN MASA</span>
                      <span className="display text-[28px]">{seat.code}</span>
                      <span className="text-[14px] text-muted">{seat.zone === "odak" ? "Odak · sessiz çalışma" : "Meydan · konuşmalı alan"}{seat.tags.includes("duvar") ? " · duvar kenarı" : ""}{seat.tags.includes("kapidan_uzak") ? " · kapıdan uzak" : ""}</span>
                    </div>
                    <button type="button" onClick={() => setSel(null)} className="text-[14px] font-semibold text-muted underline-offset-4 hover:underline">Değiştir</button>
                  </div>
                  <input type="hidden" name="seat" value={seat.code} /><input type="hidden" name="date" value={date} /><input type="hidden" name="time" value={time} />
                  <div aria-hidden="true" className="absolute -left-[9999px]"><input name="website" tabIndex={-1} autoComplete="off" /></div>
                  <input name="name" required minLength={3} placeholder="Ad soyad" aria-label="Ad soyad" autoComplete="name" className={field} />
                  <input name="phone" required type="tel" inputMode="tel" placeholder="Cep telefonu (05xx…)" aria-label="Cep telefonu" autoComplete="tel" className={field} />
                  <label className="flex items-start gap-2.5 text-[13.5px] text-muted"><input type="checkbox" name="kvkk" required className="mt-0.5 size-[18px] accent-brand" /><span><Link href="/kvkk" target="_blank" className="font-semibold text-brand">KVKK metnini</Link> okudum; rezervasyonum için bana ulaşılmasını kabul ediyorum.</span></label>
                  {!time && <p className="text-[14px] font-semibold text-bad">Önce geliş saatini seç.</p>}
                  {state?.error && <p role="alert" className="text-[14px] font-semibold text-bad">{state.error}</p>}
                  <button disabled={pending || !time} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand px-6 text-[15.5px] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60">{pending && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}Masamı ayır</button>
                  <p className="text-[12.5px] text-subtle">Ücretsizdir. Üye değilsen tek giriş ücreti kasada alınır.</p>
                </motion.form>
              ) : (
                <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 rounded-[24px] border-[1.5px] border-dashed border-line p-5 text-[15px] text-muted">
                  <MapPin className="shrink-0 text-brand" size={22} aria-hidden="true" />Haritada boş bir masaya dokun.
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {map.open && <Lookup whatsapp={whatsapp} />}
    </div>
  );
}

function Step({ n, title, children }: { n?: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        {n && <span className="flex size-7 items-center justify-center rounded-full bg-night text-[13px] font-bold text-white">{n}</span>}
        <span className="text-[16px] font-semibold">{title}</span>
      </div>
      {children}
    </div>
  );
}

function Legend() {
  const I = ({ c, t }: { c: string; t: string }) => <span className="flex items-center gap-1.5"><span className={`size-3.5 rounded ${c}`} />{t}</span>;
  return (
    <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1.5 px-1 text-[13px] text-muted">
      <I c="border-[1.5px] border-brand bg-white" t="Boş" /><I c="bg-[#D9D6CE]" t="Dolu" /><I c="bg-brand" t="Seçtiğin" />
    </div>
  );
}

function PlanSvg({ seats, filter, sel, interactive, onPick }: { seats: Seat[]; filter: FKey; sel: string | null; interactive: boolean; onPick: (c: string) => void }) {
  const H = D - X0;
  const T = ({ x, y, children, size = 0.34, fill = "#7C7F8E", w = 700 }: { x: number; y: number; children: React.ReactNode; size?: number; fill?: string; w?: number }) =>
    <text x={x} y={y} fontSize={size} fill={fill} fontWeight={w} textAnchor="middle" dominantBaseline="middle" style={{ fontFamily: "var(--font-inter)", letterSpacing: ".04em" }}>{children}</text>;
  return (
    <svg viewBox={`-0.4 -0.4 ${W + 0.8} ${H + 1.9}`} className="mx-auto block h-auto w-full max-w-[560px] select-none" role="img" aria-label="Pusula salon planı ve masalar">
      {/* alanlar */}
      <rect {...box(21.7, D, 0, W)} fill="#EEF2FF" />
      <rect {...box(X0, 21.7, 0, 9)} fill="#FBF7E8" />
      <rect {...box(13.9, 17.8, 9, W)} fill="#F1EFEA" stroke="#D9D6CE" strokeWidth={0.05} />
      <rect {...box(17.8, 21.7, 9, W)} fill="#F1EFEA" stroke="#D9D6CE" strokeWidth={0.05} />
      <rect {...box(23.9, 29.4, 7.1, W)} fill="#E4E2DC" />
      <rect {...box(29.7, 32.7, 7.6, W)} rx={0.3} fill="#FFF6D6" />
      {/* cam duvar */}
      <line x1={sx(0)} y1={sy(21.7)} x2={sx(9)} y2={sy(21.7)} stroke="#2F5BFF" strokeWidth={0.09} strokeDasharray="0.35 0.18" />
      {/* dış duvar */}
      <path d={`M0 ${H} V0 H${W} V${H}`} fill="none" stroke="#0D0F1A" strokeWidth={0.12} />
      {/* kolonlar */}
      {[[13.7, 5.6], [19.5, 5.6], [23.9, 5.6], [29.7, 5.6]].map(([x, y]) => <rect key={x} x={sx(y) - 0.2} y={sy(x) - 0.2} width={0.4} height={0.4} fill="#0D0F1A" />)}
      {/* meydan masaları */}
      <rect {...box(14.2, 19.2, 1.95, 2.85)} rx={0.12} fill="#E7DCC0" />
      {[[15.7, 7], [18.5, 7]].map(([x, y]) => <circle key={x} cx={sx(y)} cy={sy(x)} r={0.45} fill="#E7DCC0" />)}
      {/* etiketler */}
      <T x={sx(10.75)} y={sy(26.6)} size={0.36} fill="#4A4D5C">SERVİS</T>
      <T x={sx(10.1)} y={sy(31.2)} size={0.3} fill="#8A6D00">OKUMA KÖŞESİ</T>
      <T x={sx(10.75)} y={sy(15.85)} size={0.3}>ROTA 1</T>
      <T x={sx(10.75)} y={sy(19.75)} size={0.3}>ROTA 2</T>
      <T x={sx(4.5)} y={sy(31.0)} size={0.5} fill="#2F5BFF" w={800}>ODAK</T>
      <T x={sx(4.5)} y={sy(31.0) + 0.55} size={0.27} fill="#2F5BFF" w={600}>sessiz çalışma</T>
      <T x={sx(4.5)} y={sy(21.0)} size={0.5} fill="#8A6D00" w={800}>MEYDAN</T>
      <T x={sx(4.5)} y={sy(21.0) + 0.55} size={0.27} fill="#8A6D00" w={600}>konuşmak serbest</T>
      <T x={sx(2.2)} y={sy(21.7) - 0.3} size={0.22} fill="#2F5BFF">CAM DUVAR</T>
      <T x={W / 2} y={H + 0.9} size={0.34} fill="#0D0F1A">↓ GİRİŞ · KAHVE BARI</T>
      {/* masalar */}
      {seats.map((s) => {
        const on = s.code === sel, dim = !match(s, filter), can = interactive && s.free && s.active;
        const fill = on ? "#2F5BFF" : !interactive || s.free ? "#fff" : "#D9D6CE";
        const stroke = on ? "#2F5BFF" : !interactive || s.free ? "#2F5BFF" : "#C9C5BB";
        const cx = sx(s.y), cy = sy(s.x), lab = s.code.slice(2);
        const chair = s.face === "+x" ? [cx, cy + 0.62] : s.face === "+y" ? [cx + 0.62, cy] : s.face === "-y" ? [cx - 0.62, cy] : [cx, cy - 0.62];
        return (
          <g key={s.code} opacity={dim ? 0.22 : 1} onClick={() => can && onPick(s.code)} onKeyDown={(e) => { if (can && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onPick(s.code); } }}
            role={can ? "button" : undefined} tabIndex={can ? 0 : undefined} aria-label={`${s.code} ${s.free ? "boş" : "dolu"}`} aria-pressed={can ? on : undefined}
            style={{ cursor: can ? "pointer" : "default", outline: "none" }}>
            {s.zone === "odak" ? (
              <>
                <circle cx={chair[0]} cy={chair[1]} r={0.17} fill={on ? "#2F5BFF" : "#BFC2CC"} />
                <rect x={cx - s.h / 2} y={cy - s.w / 2} width={s.h} height={s.w} rx={0.08} fill={fill} stroke={stroke} strokeWidth={0.06} />
              </>
            ) : <circle cx={cx} cy={cy} r={0.34} fill={fill} stroke={stroke} strokeWidth={0.06} />}
            <text x={cx} y={cy} fontSize={s.zone === "odak" ? 0.27 : 0.24} fontWeight={700} textAnchor="middle" dominantBaseline="central" fill={on ? "#fff" : !interactive || s.free ? "#2F5BFF" : "#8B8E9A"} style={{ fontFamily: "var(--font-inter)", pointerEvents: "none" }}>{lab}</text>
            {on && <rect x={cx - (s.zone === "odak" ? s.h : 0.6) / 2 - 0.12} y={cy - (s.zone === "odak" ? s.w : 0.6) / 2 - 0.12} width={(s.zone === "odak" ? s.h : 0.6) + 0.24} height={(s.zone === "odak" ? s.w : 0.6) + 0.24} rx={0.16} fill="none" stroke="#FFD23F" strokeWidth={0.08} />}
          </g>
        );
      })}
    </svg>
  );
}

function Confirmation({ s, onNew }: { s: NonNullable<Awaited<ReturnType<typeof reserveSeat>>>; onNew: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mx-auto flex max-w-[620px] flex-col items-center gap-6 rounded-[32px] bg-night px-6 py-12 text-center text-white sm:px-12">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-accent text-night"><CheckCircle2 size={32} aria-hidden="true" /></span>
      <h2 className="display text-[30px] sm:text-[36px]">Masan ayrıldı.</h2>
      <div className="grid w-full grid-cols-3 gap-2 text-left">
        <Info icon={<Ticket size={16} />} k="Masa" v={s.seat!} />
        <Info icon={<CalendarCheck2 size={16} />} k="Gün" v={new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", weekday: "short", timeZone: "UTC" }).format(new Date(`${s.date}T12:00:00Z`))} />
        <Info icon={<Clock size={16} />} k="Geliş" v={s.time!} />
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="text-[13px] font-bold tracking-[.16em] text-white/60">REZERVASYON KODUN</span>
        <span className="display rounded-2xl bg-white px-6 py-3 text-[34px] tracking-[.18em] text-night">{s.code}</span>
      </div>
      <p className="max-w-[440px] text-[15.5px] leading-relaxed text-white/75">Kasada adını ya da bu kodu söylemen yeterli. <b className="text-white">{s.until}</b>&apos;a kadar gelmezsen masa başkasına açılır. Gelemeyeceksen bu sayfadan kod ve telefonunla iptal et. Ekran görüntüsü almayı unutma.</p>
      <button onClick={onNew} className="min-h-12 rounded-full border-[1.5px] border-white/30 px-6 text-[15px] font-semibold hover:bg-white/10">Yeni rezervasyon</button>
    </motion.div>
  );
}
const Info = ({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) => (
  <div className="flex flex-col gap-1 rounded-2xl bg-white/8 p-3.5"><span className="flex items-center gap-1.5 text-[12.5px] text-white/60">{icon}{k}</span><span className="text-[17px] font-semibold">{v}</span></div>
);

const STATUS: Record<string, string> = { booked: "Aktif", arrived: "Geldin, iyi çalışmalar", no_show: "Süresi doldu", cancelled: "İptal edildi" };
function Lookup({ whatsapp }: { whatsapp: string }) {
  const [state, action, pending] = useActionState(lookupReservation, null);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 rounded-[28px] bg-paper p-6 sm:p-9 lg:grid-cols-[1fr_1.2fr] lg:items-center">
      <div className="flex flex-col gap-2">
        <span className="display text-[24px]">Rezervasyonum</span>
        <p className="text-[15.5px] text-muted">Kodun ve telefonunla rezervasyonunu gör ya da iptal et. Kodunu kaybettiysen <a href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="font-semibold text-brand">WhatsApp&apos;tan</a> yaz.</p>
      </div>
      <form action={action} className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="code" required maxLength={6} placeholder="Kod (ör. 9B8YJQ)" aria-label="Rezervasyon kodu" className={`${field} uppercase tracking-[.12em]`} />
          <input name="phone" required type="tel" placeholder="Telefon" aria-label="Telefon" className={field} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button name="intent" value="find" disabled={pending} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-night px-5 text-[15px] font-semibold text-white disabled:opacity-60"><Search size={16} aria-hidden="true" />Göster</button>
          <button name="intent" value="cancel" disabled={pending} className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-line bg-white px-5 text-[15px] font-semibold disabled:opacity-60">İptal et</button>
        </div>
        {state?.error && <p role="alert" className="text-[14px] font-semibold text-bad">{state.error}</p>}
        {state?.code && (
          <p role="status" className="rounded-xl bg-white p-4 text-[15px]">
            {state.cancelled ? <b className="text-ok">İptal edildi. Teşekkürler, masa başkasına açıldı.</b> : <><b>{state.name}</b>, masan <b>{state.seat}</b> · {longDate(state.date!)} · {state.time} — <span className="font-semibold text-brand">{STATUS[state.status!] ?? state.status}</span></>}
          </p>
        )}
      </form>
    </div>
  );
}
