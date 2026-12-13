"use client";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Copy, Globe, List, MapPin, MessageCircle, Pencil, Plus, Trash, Upload, Users, X, BookOpen } from "lucide-react";
import { Modal, Stepper, Switch, useToast } from "@/components/overlay";
import { Alert, Button, Empty, inputCls } from "@/components/ui";
import { Chip, Money, Section } from "../paketler/board";
import { EXAM_TYPES, EXAM_TYPE_KEYS, GRADES, HALLS, endTime, examTitle, gradeShort, gradesText, type ExamType } from "@/lib/exams";
import { tl } from "@/lib/format";
import { addRegistration, deleteExam, deletePublisher, examRegistrations, removeRegistration, saveExam, savePublisher, setAttended, toggleExam, type Reg } from "./actions";

export type Publisher = { id: string; name: string; logo_url: string | null; website: string | null; active: boolean; exams: number };
export type Exam = {
  id: string; publisher_id: string | null; title: string | null; exam_type: ExamType; grades: string[]; exam_date: string; start_time: string;
  duration_min: number; hall: keyof typeof HALLS; fee: number | null; capacity: number | null; registration_open: boolean; published: boolean;
  status: "planned" | "done" | "cancelled"; note: string | null; registered: number;
};

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const DAYS = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const wd = (s: string) => new Intl.DateTimeFormat("tr-TR", { weekday: "long" }).format(parse(s));

export function Logo({ p, size = 36 }: { p: { name: string; logo_url: string | null } | null | undefined; size?: number }) {
  if (p?.logo_url) return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.logo_url} alt={p.name} style={{ width: size, height: size }} className="shrink-0 rounded-lg border border-line bg-white object-contain p-0.5" />
  );
  const ini = p ? p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toLocaleUpperCase("tr") : "P";
  return <span style={{ width: size, height: size, fontSize: size * 0.36 }} className="flex shrink-0 items-center justify-center rounded-lg bg-night font-bold text-accent">{ini}</span>;
}

export function TypeBadge({ t, small }: { t: ExamType; small?: boolean }) {
  const m = EXAM_TYPES[t];
  return <span className={`inline-flex items-center rounded-md font-bold tracking-wide ${small ? "px-1.5 py-0.5 text-[10.5px]" : "px-2 py-0.5 text-[12px]"}`} style={{ background: m.tint, color: m.color }}>{m.label}</span>;
}

export function ExamsBoard({ exams, publishers, today, canEdit }: { exams: Exam[]; publishers: Publisher[]; today: string; canEdit: boolean }) {
  const [view, setView] = useState<"cal" | "list">("cal");
  const [type, setType] = useState<"" | ExamType>("");
  const [month, setMonth] = useState(() => { const d = parse(today); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [edit, setEdit] = useState<Exam | { date: string } | null>(null);
  const [regs, setRegs] = useState<Exam | null>(null);
  const [pubs, setPubs] = useState(false);
  const [showPast, setShowPast] = useState(false);
  const pubOf = useMemo(() => new Map(publishers.map((p) => [p.id, p])), [publishers]);
  const list = useMemo(() => exams.filter((e) => !type || e.exam_type === type), [exams, type]);

  const cells = useMemo(() => {
    const first = new Date(month), start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
    return Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  }, [month]);
  const byDay = useMemo(() => { const m = new Map<string, Exam[]>(); list.forEach((e) => m.set(e.exam_date, [...(m.get(e.exam_date) ?? []), e])); return m; }, [list]);
  const upcoming = list.filter((e) => e.exam_date >= today);
  const past = list.filter((e) => e.exam_date < today).reverse();
  const groups = useMemo(() => { const g = new Map<string, Exam[]>(); upcoming.forEach((e) => { const k = e.exam_date.slice(0, 7); g.set(k, [...(g.get(k) ?? []), e]); }); return [...g.entries()]; }, [upcoming]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <nav className="inline-flex gap-1 rounded-xl border border-line bg-white p-1 shadow-card" aria-label="Görünüm">
          {([["cal", "Takvim", CalendarDays], ["list", "Liste", List]] as const).map(([k, l, I]) => (
            <button key={k} onClick={() => setView(k)} aria-pressed={view === k} className={`flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13.5px] font-semibold ${view === k ? "bg-night text-white" : "text-muted hover:bg-soft"}`}><I size={15} aria-hidden="true" />{l}</button>
          ))}
        </nav>
        <nav className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1 shadow-card" aria-label="Sınav türü">
          <button onClick={() => setType("")} aria-pressed={!type} className={`min-h-9 rounded-lg px-3 text-[13.5px] font-semibold ${!type ? "bg-night text-white" : "text-muted hover:bg-soft"}`}>Tümü</button>
          {EXAM_TYPE_KEYS.map((k) => (
            <button key={k} onClick={() => setType(k)} aria-pressed={type === k} className={`flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-[13.5px] font-semibold ${type === k ? "bg-night text-white" : "text-muted hover:bg-soft"}`}>
              <span className="size-2 rounded-full" style={{ background: EXAM_TYPES[k].color }} aria-hidden="true" />{EXAM_TYPES[k].label}
            </button>
          ))}
        </nav>
        {canEdit && <div className="ml-auto flex gap-2"><Button icon={BookOpen} onClick={() => setPubs(true)}>Yayınlar · {publishers.filter((p) => p.active).length}</Button><Button variant="primary" icon={Plus} onClick={() => setEdit({ date: today })}>Yeni deneme</Button></div>}
      </div>

      {view === "cal" ? (
        <section className="rise overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 className="text-[17px] font-semibold tracking-tight">{MONTHS[month.getMonth()]} {month.getFullYear()}</h2>
            <div className="flex items-center gap-1">
              <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Önceki ay" className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-soft"><ChevronLeft size={18} /></button>
              <button onClick={() => { const d = parse(today); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }} className="min-h-9 rounded-lg px-3 text-[13px] font-semibold text-muted hover:bg-soft">Bugün</button>
              <button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Sonraki ay" className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-soft"><ChevronRight size={18} /></button>
            </div>
          </header>
          <div className="overflow-x-auto">
            <div className="grid min-w-[760px] grid-cols-7">
              {DAYS.map((d, i) => <div key={d} className={`border-b border-line bg-[#FAFAF8] px-3 py-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] ${i >= 5 ? "text-ink" : "text-subtle"}`}>{d}</div>)}
              {cells.map((d, i) => {
                const k = iso(d), inMonth = d.getMonth() === month.getMonth(), isToday = k === today, items = byDay.get(k) ?? [];
                return (
                  <div key={k} className={`group relative min-h-[118px] border-b border-r border-soft p-1.5 ${i % 7 === 6 ? "border-r-0" : ""} ${inMonth ? "" : "bg-[#FBFBF9]"} ${i % 7 >= 5 && inMonth ? "bg-[#FFFDF5]" : ""}`}>
                    <div className="flex items-center justify-between px-1">
                      <span className={`tnum flex size-7 items-center justify-center rounded-full text-[13px] font-semibold ${isToday ? "bg-brand text-white" : inMonth ? "text-ink" : "text-line"}`}>{d.getDate()}</span>
                      {canEdit && inMonth && <button onClick={() => setEdit({ date: k })} aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]} için deneme ekle`} className="flex size-6 items-center justify-center rounded-md text-subtle opacity-0 transition hover:bg-brand-tint hover:text-brand group-hover:opacity-100 focus:opacity-100"><Plus size={15} /></button>}
                    </div>
                    <div className="mt-1 flex flex-col gap-1">
                      {items.map((e) => {
                        const m = EXAM_TYPES[e.exam_type], p = e.publisher_id ? pubOf.get(e.publisher_id) : null;
                        return (
                          <button key={e.id} onClick={() => (canEdit ? setEdit(e) : setRegs(e))} className={`flex items-center gap-1.5 rounded-lg border-l-[3px] px-1.5 py-1 text-left transition hover:brightness-95 ${e.status === "cancelled" ? "line-through opacity-50" : ""} ${!e.published ? "opacity-60" : ""}`} style={{ background: m.tint, borderColor: m.color }}>
                            <Logo p={p} size={18} />
                            <span className="flex min-w-0 flex-col leading-tight">
                              <span className="truncate text-[11.5px] font-bold" style={{ color: m.color }}>{m.label} · {e.start_time.slice(0, 5)}</span>
                              <span className="truncate text-[11px] text-muted">{p?.name ?? "Kurum denemesi"}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.length === 0 && <section className="rounded-2xl border border-line bg-white shadow-card"><Empty icon={CalendarDays} title="Yaklaşan deneme yok">{canEdit ? "Sağ üstteki “Yeni deneme” ile takvime ekleyin; sitede hemen görünür." : "Takvime henüz deneme eklenmedi."}</Empty></section>}
          {groups.map(([k, es]) => (
            <section key={k} className="flex flex-col gap-2.5">
              <h3 className="px-1 text-[13px] font-semibold uppercase tracking-[0.1em] text-subtle">{MONTHS[Number(k.slice(5)) - 1]} {k.slice(0, 4)} · {es.length} deneme</h3>
              {es.map((e) => <ExamRow key={e.id} e={e} p={e.publisher_id ? pubOf.get(e.publisher_id) : null} canEdit={canEdit} onEdit={() => setEdit(e)} onRegs={() => setRegs(e)} />)}
            </section>
          ))}
          {past.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <button onClick={() => setShowPast((x) => !x)} className="self-start px-1 text-[13px] font-semibold text-brand">{showPast ? "Geçmiş denemeleri gizle" : `Geçmiş denemeler (${past.length})`}</button>
              {showPast && past.map((e) => <ExamRow key={e.id} e={e} p={e.publisher_id ? pubOf.get(e.publisher_id) : null} canEdit={canEdit} onEdit={() => setEdit(e)} onRegs={() => setRegs(e)} past />)}
            </section>
          )}
        </div>
      )}

      <ExamEditor key={edit ? ("id" in edit ? edit.id : `new-${edit.date}`) : "none"} target={edit} publishers={publishers} onClose={() => setEdit(null)} onPublishers={() => setPubs(true)} onRegs={(e) => { setEdit(null); setRegs(e); }} />
      <PublishersModal open={pubs} onClose={() => setPubs(false)} publishers={publishers} />
      <RegsModal key={regs?.id ?? "r-none"} exam={regs} p={regs?.publisher_id ? pubOf.get(regs.publisher_id) : null} onClose={() => setRegs(null)} />
    </>
  );
}

function ExamRow({ e, p, canEdit, onEdit, onRegs, past }: { e: Exam; p: Publisher | null | undefined; canEdit: boolean; onEdit: () => void; onRegs: () => void; past?: boolean }) {
  const m = EXAM_TYPES[e.exam_type], d = parse(e.exam_date);
  const pct = e.capacity ? Math.min(100, (e.registered / e.capacity) * 100) : 0;
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const flip = () => start(async () => { const r = await toggleExam(e.id, "published", !e.published); toast("error" in r ? { tone: "error", text: r.error } : { tone: "ok", text: r.ok }); router.refresh(); });
  return (
    <article className={`rise lift flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-card sm:flex-nowrap ${past ? "opacity-70" : ""}`}>
      <div className="flex w-16 shrink-0 flex-col items-center overflow-hidden rounded-xl border border-line text-center">
        <span className="w-full py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-white" style={{ background: m.color }}>{MONTHS[d.getMonth()].slice(0, 3)}</span>
        <span className="tnum text-[24px] font-semibold leading-tight">{d.getDate()}</span>
        <span className="pb-1 text-[10.5px] text-subtle">{wd(e.exam_date).slice(0, 3)}</span>
      </div>
      <Logo p={p} size={44} />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <TypeBadge t={e.exam_type} />
          <h4 className={`truncate text-[15.5px] font-semibold ${e.status === "cancelled" ? "line-through" : ""}`}>{examTitle({ title: e.title, exam_type: e.exam_type, publisher: p?.name })}</h4>
          {e.status === "cancelled" && <span className="rounded-md bg-bad-tint px-1.5 py-0.5 text-[11px] font-semibold text-bad">İptal</span>}
          {e.status === "done" && <span className="rounded-md bg-soft px-1.5 py-0.5 text-[11px] font-semibold text-muted">Yapıldı</span>}
          {!e.published && <span className="rounded-md bg-soft px-1.5 py-0.5 text-[11px] font-semibold text-muted">Taslak</span>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
          <span className="flex items-center gap-1.5"><Clock size={14} aria-hidden="true" />{e.start_time.slice(0, 5)}–{endTime(e.start_time.slice(0, 5), e.duration_min)}</span>
          <span className="flex items-center gap-1.5"><MapPin size={14} aria-hidden="true" />{HALLS[e.hall]}</span>
          <span>{gradesText(e.grades)}</span>
          <span className="font-semibold text-ink">{e.fee ? tl(e.fee) : "Ücretsiz"}</span>
        </div>
      </div>
      <button onClick={onRegs} className="flex w-full flex-col gap-1.5 rounded-xl px-2 py-1 text-left hover:bg-soft sm:w-44">
        <span className="flex items-center justify-between text-[12.5px]"><span className="flex items-center gap-1.5 font-semibold"><Users size={14} aria-hidden="true" />{e.registered}{e.capacity ? ` / ${e.capacity}` : ""} kayıt</span>{!e.registration_open && <span className="text-subtle">kapalı</span>}</span>
        <span className="h-1.5 overflow-hidden rounded-full bg-soft"><span className="block h-full rounded-full" style={{ width: e.capacity ? `${pct}%` : e.registered ? "100%" : "0%", background: pct >= 90 ? "#C2341F" : m.color, opacity: e.capacity ? 1 : 0.35 }} /></span>
      </button>
      {canEdit && <div className="flex gap-1.5">
        <button onClick={flip} disabled={pending} title={e.published ? "Siteden kaldır" : "Sitede yayınla"} className={`flex size-10 items-center justify-center rounded-xl border ${e.published ? "border-ok/30 bg-ok-tint text-ok" : "border-line text-subtle hover:bg-soft"}`} aria-label={e.published ? "Siteden kaldır" : "Sitede yayınla"}><Globe size={17} /></button>
        <button onClick={onEdit} className="flex size-10 items-center justify-center rounded-xl border border-line text-muted hover:bg-soft hover:text-ink" aria-label="Düzenle"><Pencil size={16} /></button>
      </div>}
    </article>
  );
}

/* ───────── Deneme penceresi ───────── */
function ExamEditor({ target, publishers, onClose, onPublishers, onRegs }: { target: Exam | { date: string } | null; publishers: Publisher[]; onClose: () => void; onPublishers: () => void; onRegs: (e: Exam) => void }) {
  const cur = target && "id" in target ? target : null;
  const [v, setV] = useState({
    exam_type: (cur?.exam_type ?? "TYT") as ExamType, publisher_id: cur?.publisher_id ?? (publishers.find((p) => p.active)?.id ?? null),
    grades: cur?.grades ?? [...EXAM_TYPES.TYT.grades] as string[], exam_date: cur?.exam_date ?? (target && !("id" in target) ? target.date : ""),
    start_time: cur?.start_time.slice(0, 5) ?? "10:15", duration_min: cur?.duration_min ?? EXAM_TYPES.TYT.duration, hall: cur?.hall ?? "meydan",
    title: cur?.title ?? "", fee: cur?.fee != null ? String(cur.fee) : "", capacity: cur?.capacity != null ? String(cur.capacity) : "",
    registration_open: cur?.registration_open ?? true, published: cur?.published ?? true, status: cur?.status ?? "planned", note: cur?.note ?? "",
  });
  const set = <K extends keyof typeof v>(k: K, x: (typeof v)[K]) => setV((o) => ({ ...o, [k]: x }));
  const [err, setErr] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const m = EXAM_TYPES[v.exam_type];
  const pub = publishers.find((p) => p.id === v.publisher_id) ?? null;
  const pickType = (t: ExamType) => setV((o) => ({ ...o, exam_type: t, grades: [...EXAM_TYPES[t].grades], duration_min: EXAM_TYPES[t].duration, start_time: t === "LGS" ? "09:30" : o.start_time }));
  const flipGrade = (g: string) => set("grades", v.grades.includes(g) ? v.grades.filter((x) => x !== g) : [...v.grades, g].sort((a, b) => GRADES.indexOf(a as never) - GRADES.indexOf(b as never)));

  const save = () => start(async () => {
    setErr(null);
    const r = await saveExam({ id: cur?.id, ...v });
    if ("error" in r) { setErr(r.error); return; }
    toast({ tone: "ok", text: r.ok }); router.refresh(); onClose();
  });
  const del = () => start(async () => { if (!cur) return; const r = await deleteExam(cur.id); toast("error" in r ? { tone: "error", text: r.error } : { tone: "ok", text: r.ok }); router.refresh(); onClose(); });

  return (
    <Modal open={!!target} onClose={onClose} size="xl" title={cur ? "Denemeyi düzenle" : "Yeni deneme"} sub={cur ? `${cur.registered} kayıt var` : "Takvime eklenir; “Sitede yayınla” açıksa sitede hemen görünür."}
      icon={<CalendarDays size={20} aria-hidden="true" />}
      footer={<>
        {cur && (confirmDel
          ? <span className="mr-auto flex items-center gap-2 text-[13px]"><span className="text-bad">{cur.registered ? "Kayıt var; iptal edilsin mi?" : "Silinsin mi?"}</span><Button variant="danger" onClick={del} disabled={pending} className="min-h-9">Evet</Button><Button onClick={() => setConfirmDel(false)} className="min-h-9">Hayır</Button></span>
          : <span className="mr-auto flex gap-2"><Button variant="danger" icon={Trash} onClick={() => setConfirmDel(true)}>{cur.registered ? "İptal et" : "Sil"}</Button><Button icon={Users} onClick={() => onRegs(cur)}>Kayıtlar · {cur.registered}</Button></span>)}
        <Button onClick={onClose}>Vazgeç</Button>
        <Button variant="primary" onClick={save} disabled={pending || !v.exam_date} className="min-w-32">{pending ? "Kaydediliyor…" : cur ? "Kaydet" : "Takvime ekle"}</Button>
      </>}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex flex-col gap-6">
          <Section n={1} title="Sınav türü">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {EXAM_TYPE_KEYS.map((k) => { const t = EXAM_TYPES[k], on = v.exam_type === k; return (
                <button key={k} type="button" onClick={() => pickType(k)} aria-pressed={on} className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-2 transition" style={{ borderColor: on ? t.color : "var(--color-line)", background: on ? t.tint : "#fff" }}>
                  <span className="text-[14.5px] font-bold" style={{ color: on ? t.color : undefined }}>{t.label}</span>
                </button>
              ); })}
            </div>
            <span className="text-[12.5px] text-subtle">{m.long} · varsayılan süre {m.duration} dk</span>
          </Section>

          <Section n={2} title="Yayın">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {publishers.filter((p) => p.active || p.id === v.publisher_id).map((p) => (
                <button key={p.id} type="button" onClick={() => set("publisher_id", p.id)} aria-pressed={v.publisher_id === p.id} className={`flex items-center gap-2 rounded-xl border-2 p-2 text-left transition ${v.publisher_id === p.id ? "border-brand bg-brand-tint/50" : "border-line bg-white hover:border-[#CBD5FF]"}`}>
                  <Logo p={p} size={32} /><span className="truncate text-[13px] font-semibold">{p.name}</span>
                </button>
              ))}
              <button type="button" onClick={() => set("publisher_id", null)} aria-pressed={v.publisher_id === null} className={`flex items-center gap-2 rounded-xl border-2 p-2 text-left ${v.publisher_id === null ? "border-brand bg-brand-tint/50" : "border-line bg-white"}`}>
                <Logo p={null} size={32} /><span className="text-[13px] font-semibold">Kurum denemesi</span>
              </button>
              <button type="button" onClick={onPublishers} className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-line p-2 text-[13px] font-semibold text-brand hover:border-brand/40"><Plus size={15} />Yayın ekle</button>
            </div>
          </Section>

          <Section n={3} title="Sınıflar">
            <div className="flex flex-wrap gap-1.5">{GRADES.map((g) => <Chip key={g} on={v.grades.includes(g)} onClick={() => flipGrade(g)}>{g === "mezun" ? "Mezun" : `${g}. sınıf`}</Chip>)}</div>
            <span className="text-[12.5px] text-subtle">{gradesText(v.grades)}</span>
          </Section>

          <Section n={4} title="Tarih ve saat">
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Tarih<input type="date" value={v.exam_date} onChange={(e) => set("exam_date", e.target.value)} className={inputCls} /></label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Başlangıç<input type="time" value={v.start_time} onChange={(e) => set("start_time", e.target.value)} className={inputCls} /></label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Süre (dk)<Stepper name="dur" value={v.duration_min} onChange={(x) => set("duration_min", x)} min={15} max={600} /></label>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-subtle">Hızlı saat: {["09:30", "10:00", "10:15", "13:30", "14:00"].map((t) => <Chip key={t} on={v.start_time === t} onClick={() => set("start_time", t)}>{t.replace(":", ".")}</Chip>)}</div>
            {v.exam_date && <span className="text-[13px] font-medium text-muted">{wd(v.exam_date)} · {v.start_time.replace(":", ".")}–{endTime(v.start_time, v.duration_min).replace(":", ".")}</span>}
          </Section>

          <Section n={5} title="Ayrıntılar">
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Başlık<input value={v.title} onChange={(e) => set("title", e.target.value)} placeholder={examTitle({ title: null, exam_type: v.exam_type, publisher: pub?.name })} className={inputCls} /><span className="text-[12px] font-normal text-subtle">Boş bırakılırsa yayın ve sınav türünden oluşturulur. Örn. “Türkiye Geneli 3. Deneme”</span></label>
            <div className="flex flex-col gap-1.5 text-[13px] font-semibold">Salon<div className="flex flex-wrap gap-1.5">{(Object.keys(HALLS) as (keyof typeof HALLS)[]).map((h) => <Chip key={h} on={v.hall === h} onClick={() => set("hall", h)}>{HALLS[h]}</Chip>)}</div></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Money label="Ücret" hint="Boşsa “Ücretsiz” yazar (kulüp üyelerine dahil gibi)" value={v.fee} onChange={(x) => set("fee", x)} />
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Kontenjan<input inputMode="numeric" value={v.capacity} onChange={(e) => set("capacity", e.target.value.replace(/\D/g, ""))} placeholder="Sınırsız" className={inputCls + " h-14 text-[18px] font-semibold"} /><span className="text-[12px] font-normal text-subtle">Dolunca sitede kayıt kapanır</span></label>
            </div>
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Not<textarea value={v.note} onChange={(e) => set("note", e.target.value)} rows={2} placeholder="Örn. Optik form ve kurşun kalem getirin. Sonuçlar 48 saatte WhatsApp'tan." className={inputCls + " py-2.5"} /></label>
          </Section>

          <Section n={6} title="Yayın ayarları">
            <div className="flex flex-col divide-y divide-soft rounded-xl border border-line bg-white px-4 py-1">
              <Switch checked={v.published} onChange={(x) => set("published", x)} label="Sitede yayınla" sub="Kapalıysa yalnızca panelde görünür (taslak)." />
              <Switch checked={v.registration_open} onChange={(x) => set("registration_open", x)} label="Online kayıt açık" sub="Sitedeki “Kayıt ol” düğmesi; kontenjan dolunca kendiliğinden kapanır." />
            </div>
            {cur && <div className="flex flex-wrap gap-1.5">{([["planned", "Planlandı"], ["done", "Yapıldı"], ["cancelled", "İptal edildi"]] as const).map(([k, l]) => <Chip key={k} on={v.status === k} onClick={() => set("status", k)}>{l}</Chip>)}</div>}
          </Section>
          {err && <Alert tone="error">{err}</Alert>}
        </div>

        <aside className="flex flex-col gap-3 lg:sticky lg:top-0">
          <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-subtle">Sitede böyle görünür</span>
          <div className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-line bg-white p-4 shadow-card">
            <div className="flex items-center gap-3"><Logo p={pub} size={44} /><div className="flex min-w-0 flex-col"><TypeBadge t={v.exam_type} /><span className="mt-1 truncate text-[14.5px] font-semibold">{examTitle({ title: v.title || null, exam_type: v.exam_type, publisher: pub?.name })}</span></div></div>
            <div className="flex flex-col gap-1 text-[13px] text-muted">
              <span>{v.exam_date ? `${parse(v.exam_date).getDate()} ${MONTHS[parse(v.exam_date).getMonth()]} ${wd(v.exam_date)}` : "Tarih seçilmedi"} · {v.start_time.replace(":", ".")}</span>
              <span>{gradesText(v.grades)} · {HALLS[v.hall]}</span>
            </div>
            <div className="flex items-center justify-between border-t border-soft pt-3"><span className="text-[15px] font-semibold">{v.fee ? tl(Number(v.fee.replace(",", "."))) : "Ücretsiz"}</span><span className="rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-white" style={{ background: v.registration_open ? m.color : "#B9BCC8" }}>{v.registration_open ? "Kayıt ol" : "Kayıt kapalı"}</span></div>
          </div>
          {!v.published && <p className="rounded-xl bg-soft px-3.5 py-2.5 text-[12.5px] text-muted">Taslak: sitede görünmez.</p>}
        </aside>
      </div>
    </Modal>
  );
}

/* ───────── Yayınlar ───────── */
function PublishersModal({ open, onClose, publishers }: { open: boolean; onClose: () => void; publishers: Publisher[] }) {
  const [editing, setEditing] = useState<Publisher | "new" | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  useEffect(() => { if (!open) setEditing(null); }, [open]);
  const del = (p: Publisher) => start(async () => { const r = await deletePublisher(p.id); toast("error" in r ? { tone: "error", text: r.error } : { tone: "ok", text: r.ok }); router.refresh(); });
  return (
    <Modal open={open} onClose={onClose} size="md" title="Yayınlar" sub="Deneme veren yayınevleri ve logoları" icon={<BookOpen size={20} aria-hidden="true" />}>
      <div className="flex flex-col gap-3">
        {editing ? <PublisherForm p={editing === "new" ? null : editing} onDone={() => setEditing(null)} /> : <Button variant="primary" icon={Plus} onClick={() => setEditing("new")} className="self-start">Yeni yayın</Button>}
        {publishers.length === 0 && !editing && <Empty icon={BookOpen} title="Henüz yayın yok">Örn. 3D Yayınları, Limit, Bilgi Sarmal… Logolarıyla ekleyin; denemelerde seçilir.</Empty>}
        <ul className="flex flex-col divide-y divide-soft rounded-xl border border-line">
          {publishers.map((p) => (
            <li key={p.id} className={`flex items-center gap-3 px-3.5 py-2.5 ${p.active ? "" : "opacity-55"}`}>
              <Logo p={p} size={40} />
              <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{p.name}</span><span className="text-[12px] text-subtle">{p.exams} deneme{p.active ? "" : " · gizli"}{p.website ? ` · ${p.website.replace(/^https?:\/\//, "")}` : ""}</span></span>
              <button onClick={() => setEditing(p)} className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-soft" aria-label={`${p.name} düzenle`}><Pencil size={15} /></button>
              <button onClick={() => del(p)} disabled={pending} className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-bad-tint hover:text-bad" aria-label={`${p.name} sil`}><Trash size={15} /></button>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

function PublisherForm({ p, onDone }: { p: Publisher | null; onDone: () => void }) {
  const [preview, setPreview] = useState<string | null>(p?.logo_url ?? null);
  const [removed, setRemoved] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const submit = (f: FormData) => start(async () => {
    if (p) f.set("id", p.id);
    if (removed) f.set("remove_logo", "1");
    const r = await savePublisher(f);
    if ("error" in r) { setErr(r.error); return; }
    toast({ tone: "ok", text: r.ok }); router.refresh(); onDone();
  });
  return (
    <form action={submit} className="flex flex-col gap-3 rounded-xl border border-brand/30 bg-brand-tint/30 p-4">
      <div className="flex items-start gap-4">
        <label className="group relative flex size-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-line bg-white hover:border-brand/50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview && !removed ? <img src={preview} alt="Logo önizleme" className="size-full object-contain p-1" /> : <span className="flex flex-col items-center gap-1 text-[11px] font-semibold text-subtle"><Upload size={18} aria-hidden="true" />Logo</span>}
          <input type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPreview(URL.createObjectURL(f)); setRemoved(false); } }} />
        </label>
        <div className="flex flex-1 flex-col gap-2.5">
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Yayın adı<input name="name" defaultValue={p?.name ?? ""} required data-autofocus placeholder="Örn. Bilgi Sarmal" className={inputCls} /></label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Web sitesi<input name="website" defaultValue={p?.website ?? ""} placeholder="İsteğe bağlı" className={inputCls} /></label>
        </div>
      </div>
      <span className="text-[12px] text-subtle">Logo: kare ya da yatay PNG/SVG, şeffaf zemin en iyisi. En fazla 2 MB.{preview && !removed && <button type="button" onClick={() => setRemoved(true)} className="ml-2 font-semibold text-bad">Logoyu kaldır</button>}</span>
      {err && <Alert tone="error">{err}</Alert>}
      <div className="flex justify-end gap-2"><Button type="button" onClick={onDone}>Vazgeç</Button><Button variant="primary" disabled={pending}>{pending ? "Kaydediliyor…" : p ? "Kaydet" : "Yayını ekle"}</Button></div>
    </form>
  );
}

/* ───────── Kayıtlar ───────── */
function RegsModal({ exam, p, onClose }: { exam: Exam | null; p: Publisher | null | undefined; onClose: () => void }) {
  const [list, setList] = useState<Reg[] | null>(null);
  const [name, setName] = useState(""), [phone, setPhone] = useState(""), [grade, setGrade] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const load = async (id: string) => setList(await examRegistrations(id));
  useEffect(() => { if (exam) load(exam.id); }, [exam]);
  if (!exam) return null;
  const add = () => start(async () => { const r = await addRegistration(exam.id, name, phone, grade); if ("error" in r) { toast({ tone: "error", text: r.error }); return; } setName(""); setPhone(""); toast({ tone: "ok", text: r.ok }); load(exam.id); router.refresh(); });
  const mark = (r: Reg) => { setList((l) => l?.map((x) => (x.id === r.id ? { ...x, attended: !x.attended } : x)) ?? null); start(async () => { await setAttended(r.id, !r.attended); }); };
  const rm = (r: Reg) => start(async () => { await removeRegistration(r.id); load(exam.id); router.refresh(); });
  const copy = async () => { await navigator.clipboard.writeText((list ?? []).map((r) => `${r.full_name}\t0${r.phone}\t${r.grade ?? ""}`).join("\n")); toast({ tone: "ok", text: "Liste panoya kopyalandı." }); };
  const came = list?.filter((r) => r.attended).length ?? 0;
  const t = examTitle({ title: exam.title, exam_type: exam.exam_type, publisher: p?.name });
  return (
    <Modal open onClose={onClose} size="lg" title="Kayıtlar" sub={`${t} · ${parse(exam.exam_date).getDate()} ${MONTHS[parse(exam.exam_date).getMonth()]} ${exam.start_time.slice(0, 5)}`} icon={<Users size={20} aria-hidden="true" />}
      footer={<><span className="mr-auto text-[13px] text-muted">{list?.length ?? 0}{exam.capacity ? ` / ${exam.capacity}` : ""} kayıt · {came} geldi</span><Button icon={Copy} onClick={copy} disabled={!list?.length}>Listeyi kopyala</Button><Button onClick={onClose}>Kapat</Button></>}>
      <div className="flex flex-col gap-4">
        <div className="grid gap-2 rounded-xl border border-line bg-[#FAFAF8] p-3 sm:grid-cols-[1.4fr_1fr_120px_auto]">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ad soyad" aria-label="Ad soyad" className={inputCls} />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="05xx xxx xx xx" aria-label="Telefon" className={inputCls} />
          <select value={grade} onChange={(e) => setGrade(e.target.value)} aria-label="Sınıf" className={inputCls}><option value="">Sınıf</option>{(exam.grades.length ? exam.grades : [...GRADES]).map((g) => <option key={g} value={g}>{gradeShort(g)}</option>)}</select>
          <Button variant="primary" icon={Plus} onClick={add} disabled={pending || !name || !phone}>Ekle</Button>
        </div>
        {list === null ? <p className="py-8 text-center text-[14px] text-subtle">Yükleniyor…</p> : list.length === 0 ? <Empty icon={Users} title="Henüz kayıt yok">Sitedeki “Kayıt ol” formundan gelenler ve buradan eklediğiniz öğrenciler burada listelenir.</Empty> : (
          <ul className="flex flex-col divide-y divide-soft rounded-xl border border-line">
            {list.map((r, i) => (
              <li key={r.id} className="flex items-center gap-3 px-3.5 py-2.5">
                <span className="tnum w-6 text-[12.5px] text-subtle">{i + 1}</span>
                <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={r.attended} onChange={() => mark(r)} className="size-5" aria-label={`${r.full_name} geldi`} /></label>
                <span className="flex min-w-0 flex-1 flex-col"><span className={`truncate text-[14px] font-semibold ${r.attended ? "text-ok" : ""}`}>{r.full_name}</span><span className="tnum text-[12.5px] text-subtle">0{r.phone.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, "$1 $2 $3 $4")}{r.grade ? ` · ${gradeShort(r.grade)}` : ""}{r.member_id ? " · üye" : ""}</span></span>
                <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${r.source === "web" ? "bg-brand-tint text-brand" : "bg-soft text-muted"}`}>{r.source === "web" ? "Site" : "Panel"}</span>
                <a href={`https://wa.me/90${r.phone}`} target="_blank" rel="noreferrer" className="flex size-9 items-center justify-center rounded-lg text-ok hover:bg-ok-tint" aria-label={`${r.full_name} WhatsApp`}><MessageCircle size={16} /></a>
                <button onClick={() => rm(r)} disabled={pending} className="flex size-9 items-center justify-center rounded-lg text-subtle hover:bg-bad-tint hover:text-bad" aria-label={`${r.full_name} kaydını sil`}><X size={16} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
