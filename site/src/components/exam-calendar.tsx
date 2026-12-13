"use client";
import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarPlus, CheckCircle2, Clock, Loader2, MapPin, Users, X } from "lucide-react";
import { registerExam } from "@/app/actions";
import type { SiteExam } from "@/lib/data";
import { EXAM_TYPES, GRADES, HALLS, endTime, examTitle, gradeShort, gradesText } from "@/lib/exams";
import { tl } from "@/lib/format";

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const wd = (s: string) => new Intl.DateTimeFormat("tr-TR", { weekday: "long" }).format(parse(s));
const field = "min-h-12 w-full rounded-xl border border-line bg-white px-4 text-[16px] outline-none focus:border-brand";

export function PubMark({ p, size = 44 }: { p: SiteExam["publisher"]; size?: number }) {
  if (p?.logo) return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.logo} alt={p.name} style={{ width: size, height: size }} className="shrink-0 rounded-xl border border-line bg-white object-contain p-1" />
  );
  const ini = p ? p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toLocaleUpperCase("tr") : "P";
  return <span style={{ width: size, height: size, fontSize: size * 0.34 }} className="flex shrink-0 items-center justify-center rounded-xl bg-night font-bold text-accent">{ini}</span>;
}

function ics(e: SiteExam) {
  const t = examTitle({ title: e.title, exam_type: e.type, publisher: e.publisher?.name });
  const d = e.date.replace(/-/g, ""), s = e.time.slice(0, 5).replace(":", ""), en = endTime(e.time.slice(0, 5), e.duration).replace(":", "");
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Pusula//Deneme//TR", "BEGIN:VEVENT", `UID:${e.id}@pusula`, `DTSTART;TZID=Europe/Istanbul:${d}T${s}00`, `DTEND;TZID=Europe/Istanbul:${d}T${en}00`, `SUMMARY:${t}`, "LOCATION:Pusula Kütüphane & Kafe, Ardahan", "BEGIN:VALARM", "TRIGGER:-PT12H", "ACTION:DISPLAY", `DESCRIPTION:${t}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
}

export function ExamCard({ e, onRegister, dark }: { e: SiteExam; onRegister?: (e: SiteExam) => void; dark?: boolean }) {
  const m = EXAM_TYPES[e.type], d = parse(e.date);
  const full = e.capacity != null && e.registered >= e.capacity;
  const left = e.capacity != null ? Math.max(0, e.capacity - e.registered) : null;
  const canReg = e.open && !full && e.status === "planned";
  return (
    <article className={`group flex h-full flex-col gap-5 rounded-[28px] p-6 transition-transform duration-300 hover:-translate-y-0.5 sm:p-7 ${dark ? "bg-white/[0.06] ring-1 ring-white/10" : "bg-white ring-1 ring-line"}`}>
      <div className="flex items-start gap-4">
        <div className={`flex w-[62px] shrink-0 flex-col items-center overflow-hidden rounded-2xl text-center ${dark ? "bg-white/10" : "bg-paper"}`}>
          <span className="w-full py-1 text-[11px] font-bold uppercase tracking-wider text-white" style={{ background: m.color }}>{MONTHS[d.getMonth()].slice(0, 3)}</span>
          <span className="num pt-1 text-[26px] leading-none">{d.getDate()}</span>
          <span className={`pb-1.5 pt-0.5 text-[11px] ${dark ? "text-white/55" : "text-subtle"}`}>{wd(e.date).slice(0, 3)}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md px-2 py-0.5 text-[12px] font-bold tracking-wide" style={{ background: dark ? m.color : m.tint, color: dark ? "#fff" : m.color }}>{m.label}</span>
            {e.status === "cancelled" && <span className="rounded-md bg-[#FDECEA] px-2 py-0.5 text-[12px] font-semibold text-bad">İptal</span>}
            {e.status === "done" && <span className={`rounded-md px-2 py-0.5 text-[12px] font-semibold ${dark ? "bg-white/10 text-white/60" : "bg-paper text-muted"}`}>Yapıldı</span>}
          </div>
          <h3 className={`text-[19px] font-semibold leading-snug tracking-[-0.015em] ${e.status === "cancelled" ? "line-through opacity-60" : ""}`}>{examTitle({ title: e.title, exam_type: e.type, publisher: e.publisher?.name })}</h3>
          <span className={`text-[14px] ${dark ? "text-white/60" : "text-muted"}`}>{gradesText(e.grades)}</span>
        </div>
        <PubMark p={e.publisher} size={44} />
      </div>
      <div className={`flex flex-wrap gap-x-5 gap-y-1.5 text-[14px] ${dark ? "text-white/65" : "text-muted"}`}>
        <span className="flex items-center gap-1.5"><Clock size={15} aria-hidden="true" />{e.time.slice(0, 5).replace(":", ".")}–{endTime(e.time.slice(0, 5), e.duration).replace(":", ".")}</span>
        <span className="flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{HALLS[e.hall]}</span>
        {left != null && e.status === "planned" && <span className={`flex items-center gap-1.5 ${left <= 5 ? "font-semibold text-[#E0602B]" : ""}`}><Users size={15} aria-hidden="true" />{full ? "Kontenjan doldu" : `${left} yer kaldı`}</span>}
      </div>
      {e.note && <p className={`text-[14px] leading-relaxed ${dark ? "text-white/55" : "text-subtle"}`}>{e.note}</p>}
      <div className={`mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4 ${dark ? "border-white/10" : "border-line"}`}>
        <span className="text-[18px] font-semibold">{e.fee ? tl(e.fee) : "Ücretsiz"}</span>
        {e.status === "planned" && (
          <div className="flex items-center gap-2">
            <a href={ics(e)} download={`pusula-deneme-${e.date}.ics`} aria-label="Takvimime ekle" title="Takvimime ekle" className={`flex size-11 items-center justify-center rounded-full ${dark ? "bg-white/10 hover:bg-white/20" : "bg-paper hover:bg-line"}`}><CalendarPlus size={18} /></a>
            {onRegister && (canReg
              ? <button onClick={() => onRegister(e)} className="inline-flex min-h-11 items-center rounded-full px-5 text-[15px] font-medium text-white transition-[filter] hover:brightness-110" style={{ background: m.color }}>Kayıt ol</button>
              : <span className={`inline-flex min-h-11 items-center rounded-full px-4 text-[14px] font-semibold ${dark ? "bg-white/10 text-white/60" : "bg-paper text-muted"}`}>{full ? "Doldu" : "Kayıt kapalı"}</span>)}
          </div>
        )}
      </div>
    </article>
  );
}

export function ExamCalendar({ exams, today }: { exams: SiteExam[]; today: string }) {
  const [type, setType] = useState<string>("");
  const [grade, setGrade] = useState<string>("");
  const [reg, setReg] = useState<SiteExam | null>(null);
  const types = useMemo(() => [...new Set(exams.map((e) => e.type))], [exams]);
  const grades = useMemo(() => GRADES.filter((g) => exams.some((e) => e.grades.includes(g))), [exams]);
  const list = exams.filter((e) => (!type || e.type === type) && (!grade || e.grades.includes(grade)));
  const upcoming = list.filter((e) => e.date >= today);
  const past = list.filter((e) => e.date < today).reverse();
  const groups = useMemo(() => { const g = new Map<string, SiteExam[]>(); upcoming.forEach((e) => { const k = e.date.slice(0, 7); g.set(k, [...(g.get(k) ?? []), e]); }); return [...g.entries()]; }, [upcoming]);
  const pill = (on: boolean) => `min-h-10 rounded-full px-4 text-[14.5px] font-medium transition-colors ${on ? "bg-ink text-white" : "bg-paper text-muted hover:text-ink"}`;
  return (
    <div className="flex flex-col gap-12">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Sınav türü">
          <button onClick={() => setType("")} aria-pressed={!type} className={pill(!type)}>Tüm sınavlar</button>
          {types.map((t) => <button key={t} onClick={() => setType(t)} aria-pressed={type === t} className={pill(type === t)}><span className="mr-1.5 inline-block size-2 rounded-full align-middle" style={{ background: EXAM_TYPES[t].color }} />{EXAM_TYPES[t].label}</button>)}
        </div>
        {grades.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label="Sınıf">
          <button onClick={() => setGrade("")} aria-pressed={!grade} className={pill(!grade)}>Tüm sınıflar</button>
          {grades.map((g) => <button key={g} onClick={() => setGrade(g)} aria-pressed={grade === g} className={pill(grade === g)}>{gradeShort(g)}</button>)}
        </div>}
      </div>
      {groups.length === 0 && <div className="rounded-[28px] bg-paper px-6 py-14 text-center text-[17px] text-muted">Bu seçime uygun yaklaşan deneme yok. Takvim her hafta güncellenir.</div>}
      {groups.map(([k, es]) => (
        <section key={k} className="flex flex-col gap-5">
          <h2 className="flex items-baseline gap-3 text-[28px] font-semibold tracking-[-0.02em]">{MONTHS[Number(k.slice(5)) - 1]}<span className="text-[17px] font-normal text-subtle">{k.slice(0, 4)} · {es.length} deneme</span></h2>
          <div className="grid gap-5 md:grid-cols-2">{es.map((e) => <ExamCard key={e.id} e={e} onRegister={setReg} />)}</div>
        </section>
      ))}
      {past.length > 0 && (
        <details className="group rounded-[28px] bg-paper p-6">
          <summary className="cursor-pointer list-none text-[16px] font-semibold">Geçmiş denemeler ({past.length})</summary>
          <div className="mt-5 grid gap-4 md:grid-cols-2">{past.slice(0, 8).map((e) => <ExamCard key={e.id} e={e} />)}</div>
        </details>
      )}
      <AnimatePresence>{reg && <RegisterSheet key={reg.id} e={reg} onClose={() => setReg(null)} />}</AnimatePresence>
    </div>
  );
}

export function RegisterSheet({ e, onClose }: { e: SiteExam; onClose: () => void }) {
  const [state, action, pending] = useActionState(registerExam, null);
  const m = EXAM_TYPES[e.type], d = parse(e.date);
  const title = examTitle({ title: e.title, exam_type: e.type, publisher: e.publisher?.name });
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div role="dialog" aria-modal="true" aria-label={`${title} kaydı`} onClick={(x) => x.stopPropagation()} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", damping: 28, stiffness: 320 }}
        className="relative flex max-h-[92vh] w-full max-w-[520px] flex-col gap-5 overflow-y-auto rounded-t-[28px] bg-white p-6 sm:rounded-[28px] sm:p-8">
        <button onClick={onClose} aria-label="Kapat" className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-paper text-muted hover:text-ink"><X size={18} /></button>
        <div className="flex items-center gap-4 pr-10">
          <PubMark p={e.publisher} size={52} />
          <div className="flex flex-col gap-1"><span className="self-start rounded-md px-2 py-0.5 text-[12px] font-bold" style={{ background: m.tint, color: m.color }}>{m.label}</span><h2 className="text-[20px] font-semibold leading-snug">{title}</h2></div>
        </div>
        <div className="rounded-2xl bg-paper px-4 py-3 text-[14.5px] text-muted">{d.getDate()} {MONTHS[d.getMonth()]} {wd(e.date)} · {e.time.slice(0, 5).replace(":", ".")}–{endTime(e.time.slice(0, 5), e.duration).replace(":", ".")} · {HALLS[e.hall]} · <b className="text-ink">{e.fee ? tl(e.fee) : "Ücretsiz"}</b></div>
        {state?.ok ? (
          <div role="status" className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle2 size={48} className="text-ok" aria-hidden="true" />
            <strong className="text-[20px]">{state.duplicate ? "Zaten kayıtlısın" : "Kaydın alındı"}</strong>
            <p className="max-w-[340px] text-[15px] text-muted">Deneme günü 30 dakika önce gel; kapıda adını söylemen yeterli.{e.fee ? " Ücret deneme günü kasada alınır." : ""}</p>
            <a href={ics(e)} download={`pusula-deneme-${e.date}.ics`} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-paper px-5 text-[15px] font-medium"><CalendarPlus size={17} />Takvimime ekle</a>
          </div>
        ) : (
          <form action={action} className="flex flex-col gap-3">
            <input type="hidden" name="exam" value={e.id} />
            <div aria-hidden="true" className="absolute -left-[9999px]"><input name="website" tabIndex={-1} autoComplete="off" /></div>
            <input name="name" required minLength={3} placeholder="Öğrencinin adı soyadı" aria-label="Ad soyad" autoComplete="name" className={field} autoFocus />
            <input name="phone" required type="tel" placeholder="Telefon (öğrenci ya da veli)" aria-label="Telefon" autoComplete="tel" className={field} />
            {e.grades.length > 1 && <select name="grade" required defaultValue="" aria-label="Sınıf" className={field}><option value="" disabled>Sınıf</option>{e.grades.map((g) => <option key={g} value={g}>{gradeShort(g)}</option>)}</select>}
            {e.grades.length === 1 && <input type="hidden" name="grade" value={e.grades[0]} />}
            <label className="flex items-start gap-2.5 text-[13.5px] text-muted"><input type="checkbox" name="kvkk" required className="mt-0.5 size-[18px] accent-brand" /><span><Link href="/kvkk" target="_blank" className="font-semibold text-brand">KVKK metnini</Link> okudum; kayıt ve sonuç bilgilendirmesi için aranmayı kabul ediyorum.</span></label>
            {state?.error && <p role="alert" className="text-[14px] font-semibold text-bad">{state.error}</p>}
            <button disabled={pending} className="mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-full text-[16px] font-medium text-white disabled:opacity-70" style={{ background: m.color }}>{pending && <Loader2 size={17} className="animate-spin" aria-hidden="true" />}Kaydımı tamamla</button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}

/** Deneme Kulübü / ana sayfa için yaklaşan birkaç deneme */
export function UpcomingExams({ exams, dark }: { exams: SiteExam[]; dark?: boolean }) {
  const [reg, setReg] = useState<SiteExam | null>(null);
  return (
    <>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{exams.map((e) => <ExamCard key={e.id} e={e} onRegister={setReg} dark={dark} />)}</div>
      <AnimatePresence>{reg && <RegisterSheet key={reg.id} e={reg} onClose={() => setReg(null)} />}</AnimatePresence>
    </>
  );
}
