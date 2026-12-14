"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, Banknote, BoxSelect, Check, ChevronLeft, ChevronRight, Clock, CreditCard, Landmark, MessageCircle, Phone, Plus, Undo2, UserRound, Users, X } from "lucide-react";
import { Choice, Modal, Stepper, useToast } from "@/components/overlay";
import { Alert, Button, inputCls } from "@/components/ui";
import { tl } from "@/lib/format";
import { bookRoom, payBooking, setBookingStatus } from "./actions";

export type Room = { code: string; name: string; kind: "rota" | "kapsul"; capacity: number; area: number | null; price: number; member_price: number | null; features: string[] };
export type Booking = {
  id: string; room_code: string; from: number; to: number; starts_at: string; ends_at: string; price: number; status: "booked" | "arrived" | "no_show" | "cancelled";
  name: string; phone: string | null; guests: number; source: "web" | "panel"; code: string | null; note: string | null; paid: boolean; payment: string | null; pos: string | null; member: boolean;
};
export type MemberLite = { id: string; full_name: string; member_no: number | null; phone: string | null };

const FIRST = 9, LAST = 23, HOURS = Array.from({ length: LAST - FIRST }, (_, i) => FIRST + i);
const ST = { booked: "Bekleniyor", arrived: "Geldi", no_show: "Gelmedi", cancelled: "İptal" } as const;
const KIND = { kapsul: { l: "Kapsül", c: "#2F5BFF", t: "#E8EEFF" }, rota: { l: "Rota", c: "#5B3BB0", t: "#F0EBFA" } } as const;
const hh = (h: number) => `${String(h).padStart(2, "0")}.00`;
const shift = (iso: string, d: number) => { const x = new Date(`${iso}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + d); return x.toISOString().slice(0, 10); };
const longDay = (iso: string) => new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

export function RoomsBoard({ day, today, nowHour, rooms, bookings, members }: { day: string; today: string; nowHour: number; rooms: Room[]; bookings: Booking[]; members: MemberLite[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<"all" | "kapsul" | "rota">("all");
  const [create, setCreate] = useState<{ room: string; hour: number } | null>(null);
  const [open, setOpen] = useState<Booking | null>(null);
  const shown = rooms.filter((r) => filter === "all" || r.kind === filter);
  const active = bookings.filter((b) => b.status !== "cancelled");
  const past = (h: number) => day < today || (day === today && h < nowHour);
  const busyAt = (room: string, h: number) => active.some((b) => b.room_code === room && h >= b.from && h < b.to);
  const go = (d: string) => router.push(`/rezervasyonlar?gun=${d}`);

  const capsHours = rooms.filter((r) => r.kind === "kapsul").length * HOURS.length;
  const capsBooked = active.filter((b) => rooms.find((r) => r.code === b.room_code)?.kind === "kapsul").reduce((a, b) => a + (b.to - b.from), 0);
  const expected = active.filter((b) => b.status !== "no_show").reduce((a, b) => a + b.price, 0);
  const paid = active.filter((b) => b.paid).reduce((a, b) => a + b.price, 0);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Rezervasyon", String(active.length), `${active.filter((b) => b.source === "web").length} tanesi siteden`],
          ["Kapsül doluluğu", `%${capsHours ? Math.round((capsBooked / capsHours) * 100) : 0}`, `${capsBooked} / ${capsHours} saat`],
          ["Beklenen gelir", tl(expected), "İptal ve gelmeyenler hariç"],
          ["Tahsil edilen", tl(paid), paid < expected ? `${tl(expected - paid)} bekliyor` : "Hepsi alındı"]].map(([l, v, s]) => (
          <div key={l} className="rise flex flex-col gap-1 rounded-2xl border border-line bg-white p-5 shadow-card">
            <span className="text-[13px] font-medium text-muted">{l}</span>
            <span className="tnum text-[26px] font-semibold tracking-tight">{v}</span>
            <span className="text-[12.5px] text-subtle">{s}</span>
          </div>
        ))}
      </div>

      <section className="rise overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-1">
            <button onClick={() => go(shift(day, -1))} aria-label="Önceki gün" className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-soft"><ChevronLeft size={18} /></button>
            <h2 className="min-w-[190px] text-center text-[16px] font-semibold capitalize">{day === today ? "Bugün · " : ""}{longDay(day)}</h2>
            <button onClick={() => go(shift(day, 1))} aria-label="Sonraki gün" className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-soft"><ChevronRight size={18} /></button>
            {day !== today && <button onClick={() => go(today)} className="ml-1 min-h-9 rounded-lg px-3 text-[13px] font-semibold text-brand hover:bg-brand-tint">Bugüne dön</button>}
            <input type="date" value={day} onChange={(e) => e.target.value && go(e.target.value)} aria-label="Gün seç" className="ml-2 h-9 rounded-lg border border-line px-2 text-[13px]" />
          </div>
          <div className="flex items-center gap-2">
            <nav className="inline-flex gap-1 rounded-xl border border-line p-1" aria-label="Oda türü">
              {([["all", "Tümü"], ["kapsul", "Kapsül"], ["rota", "Rota"]] as const).map(([k, l]) => (
                <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className={`min-h-8 rounded-lg px-3 text-[13px] font-semibold ${filter === k ? "bg-night text-white" : "text-muted hover:bg-soft"}`}>{l}</button>
              ))}
            </nav>
            <Button variant="primary" icon={Plus} onClick={() => setCreate({ room: shown[0]?.code ?? rooms[0].code, hour: Math.max(FIRST, day === today ? nowHour : 10) })}>Yeni rezervasyon</Button>
          </div>
        </header>
        <div className="overflow-x-auto">
          <div className="min-w-[980px]">
            <div className="flex border-b border-line bg-[#FAFAF8]">
              <div className="w-44 shrink-0 px-4 py-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-subtle">Oda</div>
              <div className="grid flex-1" style={{ gridTemplateColumns: `repeat(${HOURS.length}, minmax(0,1fr))` }}>
                {HOURS.map((h) => <div key={h} className={`border-l border-soft py-2 text-center text-[11.5px] font-semibold tnum ${day === today && h === nowHour ? "text-brand" : "text-subtle"}`}>{hh(h)}</div>)}
              </div>
            </div>
            {shown.map((r) => {
              const k = KIND[r.kind];
              return (
                <div key={r.code} className="flex border-b border-soft last:border-0">
                  <div className="flex w-44 shrink-0 items-center gap-3 px-4 py-3">
                    <span className="flex size-9 items-center justify-center rounded-lg text-[12.5px] font-bold" style={{ background: k.t, color: k.c }}>{r.code}</span>
                    <span className="flex flex-col leading-tight"><span className="text-[14px] font-semibold">{r.name}</span><span className="text-[12px] text-subtle">{r.capacity} kişi · {tl(r.price)}/sa</span></span>
                  </div>
                  <div className="relative flex-1">
                    <div className="grid h-full min-h-[64px]" style={{ gridTemplateColumns: `repeat(${HOURS.length}, minmax(0,1fr))` }}>
                      {HOURS.map((h) => {
                        const off = past(h) || busyAt(r.code, h);
                        return <button key={h} disabled={off} onClick={() => setCreate({ room: r.code, hour: h })} aria-label={`${r.name} ${hh(h)} rezervasyon`}
                          className={`group border-l border-soft ${past(h) ? "bg-[repeating-linear-gradient(135deg,#F6F5F1,#F6F5F1_6px,#FBFAF7_6px,#FBFAF7_12px)]" : "hover:bg-brand-tint/40"} ${day === today && h === nowHour ? "bg-brand-tint/30" : ""}`}>
                          {!off && <Plus size={14} className="mx-auto text-brand opacity-0 group-hover:opacity-100" aria-hidden="true" />}
                        </button>;
                      })}
                    </div>
                    {bookings.filter((b) => b.room_code === r.code && b.status !== "cancelled").map((b) => {
                      const left = ((Math.max(b.from, FIRST) - FIRST) / HOURS.length) * 100, width = ((Math.min(b.to, LAST) - Math.max(b.from, FIRST)) / HOURS.length) * 100;
                      return (
                        <button key={b.id} onClick={() => setOpen(b)} style={{ left: `calc(${left}% + 3px)`, width: `calc(${width}% - 6px)`, background: b.status === "no_show" ? "#F3F2EE" : k.t, borderColor: b.status === "no_show" ? "#D9D6CE" : k.c }}
                          className="absolute inset-y-2 flex flex-col justify-center overflow-hidden rounded-lg border-l-[3px] px-2 text-left transition hover:brightness-95">
                          <span className={`truncate text-[12.5px] font-semibold ${b.status === "no_show" ? "text-subtle line-through" : ""}`}>{b.name}</span>
                          <span className="flex items-center gap-1 truncate text-[11px] text-muted">{hh(b.from)}–{hh(b.to)} · {b.paid ? <Check size={11} className="text-ok" aria-label="ödendi" /> : tl(b.price)}{b.source === "web" && " · site"}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <footer className="flex flex-wrap gap-4 border-t border-line px-5 py-3 text-[12.5px] text-subtle">
          <span className="flex items-center gap-1.5"><span className="size-3 rounded" style={{ background: KIND.kapsul.t, borderLeft: `3px solid ${KIND.kapsul.c}` }} />Kapsül (1–2 kişi)</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded" style={{ background: KIND.rota.t, borderLeft: `3px solid ${KIND.rota.c}` }} />Rota (6 kişi)</span>
          <span className="flex items-center gap-1.5"><Check size={13} className="text-ok" />Ödendi</span>
          <span>Boş saate tıkla → rezervasyon · kutuya tıkla → ödeme ve durum</span>
        </footer>
      </section>

      {bookings.some((b) => b.status === "cancelled") && (
        <p className="text-[13px] text-subtle">Bu gün {bookings.filter((b) => b.status === "cancelled").length} iptal edilen rezervasyon var (takvimde gösterilmez).</p>
      )}

      <CreateModal key={create ? `${create.room}-${create.hour}` : "none"} init={create} day={day} rooms={rooms} bookings={active} members={members} past={past} onClose={() => setCreate(null)} />
      <DetailModal key={open?.id ?? "d-none"} b={open} room={rooms.find((r) => r.code === open?.room_code)} onClose={() => setOpen(null)} />
    </>
  );
}

function CreateModal({ init, day, rooms, bookings, members, past, onClose }: { init: { room: string; hour: number } | null; day: string; rooms: Room[]; bookings: Booking[]; members: MemberLite[]; past: (h: number) => boolean; onClose: () => void }) {
  const [room, setRoom] = useState(init?.room ?? rooms[0]?.code);
  const [hour, setHour] = useState(init?.hour ?? 10);
  const [hours, setHours] = useState(2);
  const [guests, setGuests] = useState(1);
  const [q, setQ] = useState("");
  const [member, setMember] = useState<MemberLite | null>(null);
  const [name, setName] = useState(""), [phone, setPhone] = useState(""), [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast(); const router = useRouter();
  const r = rooms.find((x) => x.code === room)!;
  const maxLen = useMemo(() => { let n = 0; for (let h = hour; h < LAST && n < 8; h++) { if (bookings.some((b) => b.room_code === room && h >= b.from && h < b.to)) break; n++; } return n; }, [hour, room, bookings]);
  const hrs = Math.min(hours, Math.max(1, maxLen));
  const unit = member && r?.member_price != null ? r.member_price : r?.price ?? 0;
  const hits = q.trim().length >= 2 ? members.filter((m) => `${m.full_name} ${m.member_no ?? ""} ${m.phone ?? ""}`.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr"))).slice(0, 6) : [];
  const freeStarts = HOURS.filter((h) => !past(h) && !bookings.some((b) => b.room_code === room && h >= b.from && h < b.to));
  const save = () => start(async () => {
    setErr(null);
    const res = await bookRoom({ room, day, hour, hours: hrs, member_id: member?.id ?? null, name: member ? member.full_name : name, phone: member?.phone ?? phone, guests, note });
    if ("error" in res) { setErr(res.error); return; }
    toast({ tone: "ok", text: res.ok }); router.refresh(); onClose();
  });
  if (!init) return null;
  return (
    <Modal open onClose={onClose} size="lg" title="Yeni oda rezervasyonu" sub={longDay(day)} icon={<BoxSelect size={20} aria-hidden="true" />}
      footer={<><span className="mr-auto text-[14px]"><span className="text-muted">{hrs} saat × {tl(unit)} = </span><b className="tnum text-[17px]">{tl(unit * hrs)}</b>{member && r?.member_price != null && <span className="ml-2 rounded-md bg-ok-tint px-1.5 py-0.5 text-[11.5px] font-semibold text-ok">üye fiyatı</span>}</span>
        <Button onClick={onClose}>Vazgeç</Button><Button variant="primary" onClick={save} disabled={pending || maxLen < 1 || (!member && name.trim().length < 2)}>{pending ? "Kaydediliyor…" : "Rezervasyonu kaydet"}</Button></>}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2"><span className="text-[13px] font-semibold">Oda</span>
          <Choice name="room" value={room} onChange={(v) => { setRoom(v); setGuests((g) => Math.min(g, rooms.find((x) => x.code === v)!.capacity)); }} cols={rooms.length > 4 ? 3 : 2}
            items={rooms.map((x) => ({ value: x.code, label: x.name, sub: `${x.capacity} kişi · ${tl(x.price)}/sa${x.member_price != null ? ` · üye ${tl(x.member_price)}` : ""}` }))} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Başlangıç
            <select value={hour} onChange={(e) => setHour(Number(e.target.value))} className={inputCls}>{freeStarts.length ? freeStarts.map((h) => <option key={h} value={h}>{hh(h)}</option>) : <option value={hour}>Boş saat yok</option>}</select></label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Süre<Stepper name="hours" value={hrs} onChange={setHours} min={1} max={Math.max(1, maxLen)} suffix="saat" /></label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Kişi<Stepper name="guests" value={guests} onChange={setGuests} min={1} max={r?.capacity ?? 1} /></label>
        </div>
        <p className="-mt-2 flex items-center gap-1.5 text-[13px] text-muted"><Clock size={14} aria-hidden="true" />{hh(hour)}–{hh(hour + hrs)}{maxLen < 8 && maxLen > 0 && ` · bu saatten sonra en çok ${maxLen} saat boş`}</p>
        <div className="flex flex-col gap-2"><span className="text-[13px] font-semibold">Kim için?</span>
          {member ? (
            <div className="flex items-center gap-3 rounded-xl border-2 border-brand bg-brand-tint/40 px-3.5 py-2.5">
              <UserRound size={18} className="text-brand" aria-hidden="true" />
              <span className="flex flex-1 flex-col leading-tight"><span className="font-semibold">{member.full_name}</span><span className="text-[12.5px] text-muted">Üye #{member.member_no ?? "–"}{member.phone ? ` · 0${member.phone}` : ""}</span></span>
              <button onClick={() => setMember(null)} className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-white" aria-label="Üyeyi kaldır"><X size={16} /></button>
            </div>
          ) : (
            <>
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Üye ara: ad, üye no ya da telefon" aria-label="Üye ara" className={inputCls} data-autofocus />
              {hits.length > 0 && <ul className="flex flex-col divide-y divide-soft rounded-xl border border-line">{hits.map((m) => <li key={m.id}><button onClick={() => { setMember(m); setQ(""); }} className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-soft"><span className="font-semibold">{m.full_name}</span><span className="text-[12.5px] text-subtle">#{m.member_no ?? "–"}</span></button></li>)}</ul>}
              <div className="grid gap-3 sm:grid-cols-2">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ya da üye olmayan: ad soyad" aria-label="Ad soyad" className={inputCls} />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Telefon (isteğe bağlı)" inputMode="tel" aria-label="Telefon" className={inputCls} />
              </div>
            </>
          )}
        </div>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Not (isteğe bağlı)" aria-label="Not" className={inputCls} />
        {maxLen < 1 && <Alert tone="error">Seçtiğin saatte oda dolu. Başka saat ya da oda seç.</Alert>}
        {err && <Alert tone="error">{err}</Alert>}
      </div>
    </Modal>
  );
}

function DetailModal({ b, room, onClose }: { b: Booking | null; room: Room | undefined; onClose: () => void }) {
  const [method, setMethod] = useState<"cash" | "card" | "transfer">("card");
  const [pos, setPos] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast(); const router = useRouter();
  if (!b) return null;
  const run = (p: Promise<{ ok: string } | { error: string }>, close = true) => start(async () => { setErr(null); const r = await p; if ("error" in r) { setErr(r.error); return; } toast({ tone: "ok", text: r.ok }); router.refresh(); if (close) onClose(); });
  return (
    <Modal open onClose={onClose} size="md" title={b.name} sub={`${room?.name ?? b.room_code} · ${hh(b.from)}–${hh(b.to)}`} icon={<BoxSelect size={20} aria-hidden="true" />}
      footer={<>
        {b.status === "booked" && <><Button icon={Ban} variant="danger" onClick={() => run(setBookingStatus(b.id, "cancelled"))} disabled={pending} className="mr-auto">İptal et</Button>
          <Button icon={X} onClick={() => run(setBookingStatus(b.id, "no_show"))} disabled={pending}>Gelmedi</Button>{b.paid && <Button icon={Check} onClick={() => run(setBookingStatus(b.id, "arrived"))} disabled={pending}>Geldi</Button>}</>}
        {b.status === "no_show" && <Button icon={Undo2} onClick={() => run(setBookingStatus(b.id, "booked"))} disabled={pending} className="mr-auto">Geri al</Button>}
        <Button onClick={onClose}>Kapat</Button>
      </>}>
      <div className="flex flex-col gap-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-[#FAFAF8] p-4 text-[14px]">
          <div><dt className="text-[12px] text-subtle">Durum</dt><dd className="font-semibold">{ST[b.status]}{b.paid ? " · ödendi" : ""}</dd></div>
          <div><dt className="text-[12px] text-subtle">Tutar</dt><dd className="tnum font-semibold">{tl(b.price)}{b.member && <span className="ml-1.5 text-[12px] font-normal text-ok">üye</span>}</dd></div>
          <div><dt className="text-[12px] text-subtle">Kişi</dt><dd className="flex items-center gap-1.5"><Users size={14} aria-hidden="true" />{b.guests}</dd></div>
          <div><dt className="text-[12px] text-subtle">Kaynak</dt><dd>{b.source === "web" ? "Web sitesi" : "Panel"}{b.code ? ` · ${b.code}` : ""}</dd></div>
          {b.phone && <div className="col-span-2 flex items-center gap-2"><Phone size={14} className="text-subtle" aria-hidden="true" /><a href={`tel:0${b.phone}`} className="tnum font-semibold">0{b.phone}</a>
            <a href={`https://wa.me/90${b.phone}`} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-ok-tint px-2.5 py-1.5 text-[13px] font-semibold text-ok"><MessageCircle size={14} />WhatsApp</a></div>}
          {b.note && <div className="col-span-2"><dt className="text-[12px] text-subtle">Not</dt><dd>{b.note}</dd></div>}
          {b.paid && <div className="col-span-2"><dt className="text-[12px] text-subtle">Ödeme</dt><dd>{({ cash: "Nakit", card: "Kart", transfer: "Havale" } as Record<string, string>)[b.payment ?? ""] ?? b.payment}{b.pos ? ` · POS ${b.pos}` : ""}</dd></div>}
        </dl>
        {!b.paid && b.status !== "cancelled" && b.status !== "no_show" && (
          <div className="flex flex-col gap-3 rounded-xl border border-line p-4">
            <span className="text-[14px] font-semibold">Ödeme al ve odaya al</span>
            <Choice name="method" value={method} onChange={setMethod} items={[{ value: "card", label: "Kart", icon: <CreditCard size={16} /> }, { value: "cash", label: "Nakit", icon: <Banknote size={16} /> }, { value: "transfer", label: "Havale", icon: <Landmark size={16} /> }]} />
            {method === "card" && <input value={pos} onChange={(e) => setPos(e.target.value)} placeholder="POS fiş numarası" aria-label="POS fiş numarası" className={inputCls} />}
            <Button variant="primary" onClick={() => run(payBooking(b.id, method, pos))} disabled={pending || (method === "card" && !pos.trim())}>{tl(b.price)} tahsil et</Button>
            <span className="text-[12.5px] text-subtle">Tahsilat gün sonu ve raporlarda “Oda kiralama” olarak görünür.</span>
          </div>
        )}
        {err && <Alert tone="error">{err}</Alert>}
      </div>
    </Modal>
  );
}
