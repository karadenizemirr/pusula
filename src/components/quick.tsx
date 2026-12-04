"use client";
import { Fragment, createContext, useActionState, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft, ArrowUpRight, CalendarCheck2, ChevronRight, CornerDownLeft, ExternalLink, Loader2, MessageCircle, NotebookPen,
  Plus, Printer, QrCode, Receipt, Search, ShoppingBasket, Snowflake, Ticket, UserPlus, Vault, Wallet, Calculator, Armchair, type LucideIcon,
} from "lucide-react";
import { Drawer, Kbd, Modal, useToast } from "./overlay";
import { Avatar, Badge, Button, inputCls } from "./ui";
import { ALL_PAGES, norm } from "./nav";
import { searchMembers, type MemberHit } from "@/app/(panel)/adisyon/actions";
import { freezeQuick, memberSummary, sellContext, type MemberSummary, type SellContext } from "@/app/(panel)/quick/actions";
import { scan } from "@/app/(panel)/kasa/actions";
import { addNote } from "@/app/(panel)/uyeler/actions";
import { addExpense } from "@/app/(panel)/giderler/actions";
import { EXPENSE, waLink } from "@/lib/ops";
import { SellForm } from "@/app/(panel)/paket-sat/form";
import { NewMemberForm } from "@/app/(panel)/uyeler/yeni/form";
import { date, initials, time, tl, todayISO } from "@/lib/format";

type Layer =
  | { k: "palette" } | { k: "actions" } | { k: "new" } | { k: "sell"; member?: string | null }
  | { k: "member"; id: string } | { k: "freeze"; m: MemberSummary } | { k: "expense" } | null;

type Q = {
  palette: () => void; actions: () => void; newMember: () => void;
  sell: (member?: string | null) => void; member: (id: string) => void; expense: () => void;
};
const Ctx = createContext<Q | null>(null);
export const useQuick = () => {
  const q = useContext(Ctx);
  if (!q) throw new Error("useQuick yalnızca QuickProvider içinde");
  return q;
};

const typing = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));
};

export function QuickProvider({ children }: { children: React.ReactNode }) {
  const [layer, setLayer] = useState<Layer>(null);
  const close = useCallback(() => setLayer(null), []);
  const api = useMemo<Q>(() => ({
    palette: () => setLayer({ k: "palette" }),
    actions: () => setLayer({ k: "actions" }),
    newMember: () => setLayer({ k: "new" }),
    sell: (member) => setLayer({ k: "sell", member }),
    member: (id) => setLayer({ k: "member", id }),
    expense: () => setLayer({ k: "expense" }),
  }), []);

  // Kısayollar: Ctrl/⌘+K ya da "/" arama, "+" hızlı işlem, "Y" yeni üye
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setLayer((l) => (l?.k === "palette" ? null : { k: "palette" })); return; }
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey || layer || document.querySelector("[role=dialog]")) return;
      if (e.key === "/") { e.preventDefault(); setLayer({ k: "palette" }); }
      else if (e.key === "+") { e.preventDefault(); setLayer({ k: "actions" }); }
      else if (e.key.toLowerCase() === "y") { e.preventDefault(); setLayer({ k: "new" }); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [layer]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <Palette open={layer?.k === "palette"} onClose={close} api={api} />
      <QuickActions open={layer?.k === "actions"} onClose={close} api={api} />
      <NewMemberFlow open={layer?.k === "new"} onClose={close} api={api} />
      <SellModal open={layer?.k === "sell"} member={layer?.k === "sell" ? layer.member : null} onClose={close} api={api} />
      <MemberDrawer id={layer?.k === "member" ? layer.id : null} onClose={close} api={api} onFreeze={(m) => setLayer({ k: "freeze", m })} />
      <ExpenseModal open={layer?.k === "expense"} onClose={close} />
      <FreezeModal m={layer?.k === "freeze" ? layer.m : null} onClose={(id) => (id ? setLayer({ k: "member", id }) : close())} />
    </Ctx.Provider>
  );
}

/** Üye adına tıklanınca çekmeceyi açar; Ctrl/⌘ ile tıklanırsa tam sayfaya gider */
export function MemberLink({ id, children, className }: { id: string; children: React.ReactNode; className?: string }) {
  const q = useContext(Ctx);
  return (
    <Link href={`/uyeler/${id}`} className={className}
      onClick={(e) => { if (!q || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); q.member(id); }}>
      {children}
    </Link>
  );
}

/* ───────── Hızlı işlem düğmesi (üst çubuk ve alt çubuk) ───────── */
export function QuickButton({ compact }: { compact?: boolean }) {
  const q = useQuick();
  return (
    <button onClick={q.actions} className={compact
      ? "flex size-14 -translate-y-3 items-center justify-center rounded-2xl bg-brand text-white shadow-[0_10px_24px_-6px_rgba(47,91,255,.6)] active:scale-95"
      : "inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-3.5 text-[14px] font-semibold text-white shadow-[0_1px_2px_rgba(47,91,255,.35)] hover:bg-brand-dark"} aria-label="Hızlı işlem">
      <Plus size={compact ? 26 : 17} strokeWidth={2.4} aria-hidden="true" />{!compact && <span className="hidden sm:inline">Hızlı işlem</span>}
    </button>
  );
}

export function SearchButton() {
  const q = useQuick();
  return (
    <button onClick={q.palette} className="flex h-10 w-full max-w-md items-center gap-2.5 rounded-xl border border-line bg-white px-3 text-left text-[14px] text-subtle shadow-[0_1px_2px_rgba(13,15,26,.04)] transition hover:border-[#CFCDC6]">
      <Search size={16} aria-hidden="true" /><span className="flex-1 truncate">Üye, sayfa ya da işlem ara</span>
      <span className="hidden items-center gap-1 sm:flex"><Kbd>Ctrl</Kbd><Kbd>K</Kbd></span>
    </button>
  );
}

/* ───────── Hızlı işlemler ───────── */
type Act = { label: string; sub: string; icon: LucideIcon; tone: string; run?: (api: Q) => void; href?: string; keys: string };
const ACTIONS: Act[] = [
  { label: "QR okut", sub: "Giriş ya da çıkış", icon: QrCode, tone: "bg-night text-accent", href: "/kasa", keys: "giris cikis kasa" },
  { label: "Yeni üye", sub: "Kayıt ve paket satışı", icon: UserPlus, tone: "bg-brand-tint text-brand", run: (a) => a.newMember(), keys: "kayit uye ekle" },
  { label: "Paket sat", sub: "Yeni ya da yenileme", icon: Wallet, tone: "bg-ok-tint text-ok", run: (a) => a.sell(), keys: "uyelik yenile sat" },
  { label: "Tek giriş", sub: "Günlük bilet", icon: Ticket, tone: "bg-[#FFF6CC] text-[#7A5D00]", href: "/kasa#tek-giris", keys: "bilet gunluk" },
  { label: "Adisyon", sub: "Kahve, atıştırmalık, fotokopi", icon: ShoppingBasket, tone: "bg-[#FFF6CC] text-[#7A5D00]", href: "/adisyon", keys: "satis bar" },
  { label: "Masa ayır", sub: "Salon haritası", icon: Armchair, tone: "bg-brand-tint text-brand", href: "/masalar", keys: "rezervasyon koltuk" },
  { label: "Tahsilat al", sub: "Taksit ve borçlar", icon: CalendarCheck2, tone: "bg-ok-tint text-ok", href: "/tahsilatlar", keys: "taksit odeme" },
  { label: "Gider ekle", sub: "Fatura, tedarik, kira", icon: Calculator, tone: "bg-bad-tint text-bad", run: (a) => a.expense(), keys: "harcama fatura" },
  { label: "Gün sonu", sub: "Kasayı kapat", icon: Vault, tone: "bg-violet-tint text-violet", href: "/gun-sonu", keys: "kapanis vardiya" },
];

function QuickActions({ open, onClose, api }: { open: boolean; onClose: () => void; api: Q }) {
  const router = useRouter();
  const go = (a: Act) => { if (a.run) a.run(api); else { onClose(); router.push(a.href!); } };
  return (
    <Modal open={open} onClose={onClose} title="Hızlı işlem" sub="Ne yapmak istiyorsun?" size="lg">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {ACTIONS.map((a) => (
          <button key={a.label} onClick={() => go(a)} className="group flex min-h-[104px] flex-col items-start gap-3 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-brand/40 hover:shadow-card active:scale-[.98]">
            <span className={`flex size-11 items-center justify-center rounded-xl ${a.tone}`}><a.icon size={21} aria-hidden="true" /></span>
            <span className="flex flex-col gap-0.5"><span className="text-[15px] font-semibold">{a.label}</span><span className="text-[12.5px] text-subtle">{a.sub}</span></span>
          </button>
        ))}
      </div>
      <p className="mt-4 hidden items-center gap-2 text-[12.5px] text-subtle sm:flex">Kısayollar: <Kbd>/</Kbd> ara · <Kbd>+</Kbd> hızlı işlem · <Kbd>Y</Kbd> yeni üye</p>
    </Modal>
  );
}

/* ───────── Arama paleti ───────── */
type Row = { key: string; icon: LucideIcon | null; label: string; sub?: string; badge?: string; who?: MemberHit; run: () => void };

function Palette({ open, onClose, api }: { open: boolean; onClose: () => void; api: Q }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<MemberHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState(0);
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) { setQ(""); setHits([]); setSel(0); } }, [open]);
  useEffect(() => {
    clearTimeout(t.current);
    if (q.trim().length < 2) { setHits([]); setBusy(false); return; }
    setBusy(true);
    t.current = setTimeout(async () => { setHits(await searchMembers(q)); setBusy(false); }, 200);
  }, [q]);

  const rows = useMemo<Row[]>(() => {
    const n = norm(q.trim());
    const acts = ACTIONS.filter((a) => !n || norm(`${a.label} ${a.keys}`).includes(n)).map<Row>((a) => ({
      key: "a" + a.label, icon: a.icon, label: a.label, sub: a.sub,
      run: () => { if (a.run) a.run(api); else { onClose(); router.push(a.href!); } },
    }));
    const pages = ALL_PAGES.filter((p) => n && norm(`${p.label} ${p.keys ?? ""}`).includes(n)).map<Row>((p) => ({
      key: "p" + p.href, icon: p.icon, label: p.label, sub: "Sayfaya git", run: () => { onClose(); router.push(p.href); },
    }));
    const mem = hits.map<Row>((h) => ({
      key: "m" + h.id, icon: null, who: h, label: h.full_name, badge: h.display_status,
      sub: `No ${h.member_no}${h.package_name ? ` · ${h.package_name}` : ""}${h.days_left != null ? ` · ${h.days_left} gün` : ""}`,
      run: () => api.member(h.id),
    }));
    return [...mem, ...acts.slice(0, n ? 4 : 9), ...pages.slice(0, 6)];
  }, [q, hits, api, onClose, router]);

  useEffect(() => setSel(0), [rows.length, q]);
  useEffect(() => { list.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" }); }, [sel]);
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(rows.length - 1, s + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); rows[sel]?.run(); }
  };
  const memberCount = hits.length;

  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title="Ara" sub="Üye adı, üye no, telefon ya da yapmak istediğin iş" size="md">
      <div className="-mx-1 flex flex-col gap-3" onKeyDown={key}>
        <label className="relative block">
          <span className="sr-only">Ara</span>
          <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <input data-autofocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Örn. Elif, 1042, 0532… ya da gider"
            className="h-12 w-full rounded-xl border border-line bg-white pl-11 pr-10 text-[15px] outline-none focus:border-brand focus:ring-4 focus:ring-brand/10" aria-controls="palet-liste" aria-activedescendant={rows[sel] ? `palet-${sel}` : undefined} />
          {busy && <Loader2 size={17} className="absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin text-subtle" aria-hidden="true" />}
        </label>
        <div ref={list} id="palet-liste" role="listbox" className="flex max-h-[52dvh] flex-col gap-0.5 overflow-y-auto">
          {memberCount > 0 && <span className="px-2 pb-1 pt-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-subtle">Üyeler</span>}
          {rows.map((r, i) => (
            <Fragment key={r.key}>
              {i === memberCount && <span className="px-2 pb-1 pt-3 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-subtle">{q.trim() ? "İşlemler ve sayfalar" : "Hızlı işlemler"}</span>}
              <button id={`palet-${i}`} data-i={i} role="option" aria-selected={i === sel} onMouseMove={() => setSel(i)} onClick={r.run}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-2.5 py-2 text-left ${i === sel ? "bg-brand-tint/70" : ""}`}>
                {r.who ? <Avatar text={initials(r.who.full_name)} size={36} /> : r.icon && <span className="flex size-9 items-center justify-center rounded-lg bg-soft text-muted"><r.icon size={17} aria-hidden="true" /></span>}
                <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14.5px] font-semibold">{r.label}</span>{r.sub && <span className="truncate text-[12.5px] text-subtle">{r.sub}</span>}</span>
                {r.badge && <Badge>{r.badge}</Badge>}
                {i === sel && <CornerDownLeft size={15} className="text-subtle" aria-hidden="true" />}
              </button>
            </Fragment>
          ))}
          {q.trim().length >= 2 && !busy && rows.length === 0 && <p className="px-2 py-6 text-center text-[14px] text-subtle">&quot;{q}&quot; için sonuç yok.</p>}
        </div>
        <div className="hidden items-center gap-3 border-t border-soft pt-3 text-[12px] text-subtle sm:flex"><Kbd>↑</Kbd><Kbd>↓</Kbd> seç <Kbd>Enter</Kbd> aç <Kbd>Esc</Kbd> kapat</div>
      </div>
    </Modal>
  );
}

/* ───────── Yeni üye: kayıt → paket ───────── */
function NewMemberFlow({ open, onClose, api }: { open: boolean; onClose: () => void; api: Q }) {
  const toast = useToast();
  const router = useRouter();
  const done = useCallback((r: { id: string; candidate: boolean }) => {
    router.refresh();
    if (r.candidate) { toast({ tone: "ok", text: "Aday olarak kaydedildi." }); api.member(r.id); }
    else { toast({ tone: "ok", text: "Üye kaydedildi. Şimdi paketi seçin." }); api.sell(r.id); }
  }, [api, router, toast]);
  return (
    <Modal open={open} onClose={onClose} title="Yeni üye" sub={<Steps at={0} />} size="lg" icon={<UserPlus size={20} aria-hidden="true" />}>
      <NewMemberForm onDone={done} bare />
    </Modal>
  );
}

function Steps({ at }: { at: 0 | 1 }) {
  return (
    <span className="flex items-center gap-2 text-[13px]">
      {["Üye bilgileri", "Paket ve ödeme"].map((s, i) => (
        <span key={s} className="flex items-center gap-2">
          {i > 0 && <ChevronRight size={14} className="text-line" aria-hidden="true" />}
          <span className={`flex size-5 items-center justify-center rounded-full text-[11px] font-bold ${i <= at ? "bg-brand text-white" : "bg-soft text-subtle"}`}>{i + 1}</span>
          <span className={i === at ? "font-semibold text-ink" : "hidden text-subtle sm:inline"}>{s}</span>
        </span>
      ))}
    </span>
  );
}

/* ───────── Paket sat ───────── */
function SellModal({ open, member, onClose, api }: { open: boolean; member?: string | null; onClose: () => void; api: Q }) {
  const [ctx, setCtx] = useState<SellContext | null>(null);
  const toast = useToast();
  const router = useRouter();
  useEffect(() => { if (!open) { setCtx(null); return; } let on = true; sellContext(member).then((c) => on && setCtx(c)); return () => { on = false; }; }, [open, member]);
  const done = useCallback((r: { id: string; member_id: string }) => {
    router.refresh();
    toast({ tone: "ok", text: "Satış kaydedildi.", action: { label: "Kartı yazdır", onClick: () => window.open(`/kart/${r.member_id}`, "_blank") } });
    api.member(r.member_id);
  }, [api, router, toast]);
  return (
    <Modal open={open} onClose={onClose} title={ctx?.member ? `${ctx.member.full_name} · paket` : "Paket sat"} sub={member ? <Steps at={1} /> : "Üyelik, yıllık ve kulüp paketleri"} size="xl" icon={<Wallet size={20} aria-hidden="true" />}>
      {!ctx ? <Loading /> : (
        <SellForm pkgs={ctx.pkgs} member={ctx.member} today={ctx.today} suggestedStart={ctx.suggestedStart} discounts={ctx.discounts}
          referralDays={ctx.referralDays} cap={ctx.cap} active={ctx.active} hasCurrent={ctx.hasCurrent} admin={ctx.admin} onDone={done} />
      )}
    </Modal>
  );
}

function Loading() {
  return <div className="flex items-center justify-center gap-2 py-16 text-[14px] text-subtle"><Loader2 size={18} className="animate-spin" aria-hidden="true" />Yükleniyor…</div>;
}

/* ───────── Üye çekmecesi ───────── */
function MemberDrawer({ id, onClose, api, onFreeze }: { id: string | null; onClose: () => void; api: Q; onFreeze: (m: MemberSummary) => void }) {
  const [m, setM] = useState<MemberSummary | null | undefined>(undefined);
  const [hall, setHall] = useState<"odak" | "meydan">("odak");
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const toast = useToast();
  const router = useRouter();
  const load = useCallback(async (x: string) => setM(await memberSummary(x)), []);
  useEffect(() => { setM(undefined); if (id) load(id); }, [id, load]);

  const toggle = () => m && start(async () => {
    const r = await scan(String(m.member_no), hall);
    if (r.result === "checked_in") toast({ tone: "ok", text: `${m.full_name.split(" ")[0]} içeri alındı${r.warning ? ` · ${r.warning}` : ""}.` });
    else if (r.result === "checked_out") toast({ tone: "ok", text: `${m.full_name.split(" ")[0]} çıkış yaptı.` });
    else if (r.result === "denied") toast({ tone: "error", text: r.detail });
    else toast({ tone: "error", text: r.result === "error" ? r.message : "Üye bulunamadı." });
    router.refresh(); load(m.id);
  });
  const saveNote = (warn: boolean) => m && note.trim() && start(async () => {
    const f = new FormData(); f.set("member_id", m.id); f.set("body", note); if (warn) f.set("kind", "warning");
    await addNote(f); setNote(""); toast({ tone: "ok", text: warn ? "Uyarı eklendi." : "Not eklendi." }); load(m.id);
  });

  const active = m && ["Aktif", "Bitiyor", "Donduruldu"].includes(m.display_status);
  const hm = (n: number) => `${Math.floor(n / 60)} sa ${n % 60} dk`;
  return (
    <Drawer open={!!id} onClose={onClose} title={m ? m.full_name : "Üye"}
      actions={m ? <Link href={`/uyeler/${m.id}`} onClick={onClose} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold text-brand hover:bg-brand-tint"><ExternalLink size={15} aria-hidden="true" />Tam kart</Link> : null}>
      {m === undefined ? <Loading /> : m === null ? <p className="py-10 text-center text-[14px] text-subtle">Üye bulunamadı.</p> : (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3.5">
            <Avatar text={initials(m.full_name)} size={56} tone={m.display_status === "Aday" ? "violet" : m.display_status === "Süresi doldu" ? "red" : "blue"} />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2"><Badge>{m.display_status}</Badge>{m.inside && <Badge>İçeride</Badge>}</div>
              <span className="text-[13.5px] text-muted">No {m.member_no} · {m.exam ?? "Sınav yok"} · {m.phone.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, "0$1 $2 $3 $4")}</span>
            </div>
          </div>

          {/* Ana işlem: giriş-çıkış */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-3.5">
            {m.inside ? (
              <p className="text-[13.5px] text-muted"><b className="text-ink">{m.inside.hall === "odak" ? "Odak Salonu" : "Meydan"}</b>&apos;da, {time(m.inside.since)}&apos;den beri içeride.</p>
            ) : (
              <div role="radiogroup" aria-label="Salon" className="grid grid-cols-2 gap-1 rounded-xl bg-soft p-1">
                {(["odak", "meydan"] as const).map((h) => (
                  <button key={h} role="radio" aria-checked={hall === h} onClick={() => setHall(h)} className={`min-h-10 rounded-lg text-[14px] font-semibold transition ${hall === h ? "bg-white text-ink shadow-card" : "text-muted"}`}>{h === "odak" ? "Odak Salonu" : "Meydan"}</button>
                ))}
              </div>
            )}
            <Button variant={m.inside ? "dark" : "primary"} onClick={toggle} disabled={pending || (!active && !m.inside)} icon={m.inside ? ArrowUpRight : ArrowDownLeft} className="min-h-12 text-[15px]">
              {pending ? "İşleniyor…" : m.inside ? "Çıkış yap" : active ? "Giriş yap" : "Aktif paketi yok"}
            </Button>
          </div>

          {/* Üyelik */}
          <div className="flex flex-col gap-3 rounded-2xl bg-brand p-4 text-white">
            {active ? (
              <>
                <div className="flex items-center justify-between"><span className="text-[12px] font-semibold tracking-[0.12em] text-white/80">ÜYELİK</span><span className="rounded-full bg-accent px-2.5 py-0.5 text-[12.5px] font-bold text-night">{m.package_name}</span></div>
                <div className="flex items-end justify-between"><span className="tnum text-[30px] font-semibold leading-none">{m.days_left} gün</span><span className="text-[13px] text-white/80">bitiş {date(m.ends_on, { day: "numeric", month: "long" })}</span></div>
                <div className="flex justify-between text-[13px] text-white/85"><span>Dondurma hakkı</span><b>{m.freeze_days_left ?? 0} gün</b></div>
              </>
            ) : <p className="text-[14px]"><b>Aktif üyelik yok.</b> Paket satarak başlatın.</p>}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="primary" icon={Wallet} onClick={() => api.sell(m.id)} className="min-h-11">{active ? "Paket yenile" : "Paket sat"}</Button>
            <Button icon={Snowflake} onClick={() => onFreeze(m)} disabled={!active || !m.membership_id || !(m.freeze_days_left ?? 0)} className="min-h-11">Dondur</Button>
            <a href={waLink(m.phone)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-card hover:bg-soft"><MessageCircle size={16} aria-hidden="true" />WhatsApp</a>
            <a href={`/kart/${m.id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-card hover:bg-soft"><Printer size={16} aria-hidden="true" />Kart yazdır</a>
          </div>

          {m.due.count > 0 && (
            <Link href={`/uyeler/${m.id}`} onClick={onClose} className={`flex items-center gap-3 rounded-2xl border p-3.5 ${m.due.overdue ? "border-[#F3C7C0] bg-bad-tint/60" : "border-line bg-white"}`}>
              <Receipt size={18} className={m.due.overdue ? "text-bad" : "text-muted"} aria-hidden="true" />
              <span className="flex-1 text-[13.5px]"><b>{m.due.count} taksit bekliyor · {tl(m.due.sum)}</b>{m.due.overdue ? <span className="text-bad"> · {m.due.overdue} gecikmiş</span> : null}</span>
              <ChevronRight size={16} className="text-subtle" aria-hidden="true" />
            </Link>
          )}

          <div className="grid grid-cols-3 gap-2">
            {[["Son 30 gün", `${m.visits30} giriş`], ["Bu hafta", hm(m.week_minutes)], ["Son giriş", m.last_visit_at ? date(m.last_visit_at, { day: "numeric", month: "short" }) : "—"]].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1 rounded-xl border border-line bg-white p-3"><span className="text-[11.5px] text-subtle">{k}</span><span className="tnum text-[15px] font-semibold">{v}</span></div>
            ))}
          </div>

          {m.visits.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="text-[13px] font-semibold text-muted">Son girişler</h3>
              <ul className="flex flex-col divide-y divide-soft rounded-2xl border border-line bg-white">
                {m.visits.map((v) => (
                  <li key={v.at} className="flex items-center justify-between px-3.5 py-2.5 text-[13.5px]">
                    <span>{date(v.at, { weekday: "short", day: "numeric", month: "short" })} · {v.hall === "odak" ? "Odak" : "Meydan"}</span>
                    <span className="tnum text-muted">{time(v.at)}–{v.out ? time(v.out) : "içeride"}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="flex flex-col gap-2">
            <h3 className="text-[13px] font-semibold text-muted">Notlar</h3>
            {m.notes.map((n) => (
              <p key={n.at} className={`rounded-xl px-3.5 py-2.5 text-[13.5px] ${n.kind === "warning" ? "bg-bad-tint text-bad" : "bg-white text-ink ring-1 ring-line"}`}>{n.body}<span className="block pt-0.5 text-[11.5px] text-subtle">{date(n.at, { day: "numeric", month: "short" })}</span></p>
            ))}
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Not ekle…" className={`${inputCls} py-2.5`} />
            <div className="flex gap-2"><Button icon={NotebookPen} onClick={() => saveNote(false)} disabled={!note.trim() || pending}>Not ekle</Button><Button variant="danger" onClick={() => saveNote(true)} disabled={!note.trim() || pending}>Uyarı olarak ekle</Button></div>
          </section>
        </div>
      )}
    </Drawer>
  );
}

/* ───────── Dondurma ───────── */
function FreezeModal({ m, onClose }: { m: MemberSummary | null; onClose: (backTo?: string) => void }) {
  const [start, setStart] = useState(todayISO());
  const [days, setDays] = useState(7);
  const [err, setErr] = useState<string | null>(null);
  const [pending, run] = useTransition();
  const toast = useToast();
  const router = useRouter();
  useEffect(() => { if (m) { setStart(todayISO()); setDays(Math.min(7, m.freeze_days_left ?? 7)); setErr(null); } }, [m]);
  if (!m) return null;
  const max = m.freeze_days_left ?? 0;
  const save = () => run(async () => {
    const r = await freezeQuick({ member_id: m.id, membership_id: m.membership_id!, starts_on: start, days });
    if (!r.ok) { setErr(r.message); return; }
    toast({ tone: "ok", text: `Dondurma kaydedildi. Yeni bitiş: ${date(r.ends_on, { day: "numeric", month: "long" })}.` });
    router.refresh(); onClose(m.id);
  });
  return (
    <Modal open onClose={() => onClose(m.id)} title="Üyeliği dondur" sub={`${m.full_name} · kalan hak ${max} gün`} size="sm" icon={<Snowflake size={20} aria-hidden="true" />}
      footer={<><Button onClick={() => onClose(m.id)}>Vazgeç</Button><Button variant="primary" onClick={save} disabled={pending || days < 3 || days > max}>{pending ? "Kaydediliyor…" : `${days} gün dondur`}</Button></>}>
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Başlangıç<input type="date" value={start} min={todayISO()} onChange={(e) => setStart(e.target.value)} className={inputCls} /></label>
        <div className="flex flex-col gap-1.5 text-[13px] font-semibold">
          <span>Gün sayısı</span>
          <div className="flex flex-wrap gap-2">
            {[3, 7, 14, 30].filter((d) => d <= max).map((d) => (
              <button key={d} type="button" onClick={() => setDays(d)} className={`min-h-11 min-w-16 rounded-xl border-2 px-3 text-[14px] font-semibold ${days === d ? "border-brand bg-brand-tint/60 text-brand-dark" : "border-line bg-white"}`}>{d} gün</button>
            ))}
            <input type="number" min={3} max={max} value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Özel gün sayısı" className={`${inputCls} w-24`} />
          </div>
          <span className="text-[12px] font-normal text-subtle">En az 3 gün. Üyelik bitişi dondurulan gün kadar uzar.</span>
        </div>
        {err && <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{err}</p>}
      </div>
    </Modal>
  );
}


/** Sayfalardaki "Yeni üye", "Paket sat" düğmeleri: ayrı sayfa yerine pencere açar (sunucu sayfalarından da kullanılır) */
const TRIGGER_ICONS = { user: UserPlus, wallet: Wallet } as const;
export function QuickTrigger({ kind, member, children, variant = "secondary", icon, className = "" }: {
  kind: "new" | "sell" | "member"; member?: string; children: React.ReactNode; variant?: "primary" | "secondary" | "dark"; icon?: keyof typeof TRIGGER_ICONS; className?: string;
}) {
  const q = useQuick();
  const run = () => (kind === "new" ? q.newMember() : kind === "sell" ? q.sell(member) : member && q.member(member));
  return <Button type="button" variant={variant} icon={icon ? TRIGGER_ICONS[icon] : undefined} onClick={run} className={className}>{children}</Button>;
}

/* ───────── Hızlı gider ───────── */
const QUICK_CATS = ["tedarik_bar", "tedarik_kirtasiye", "bakim", "elektrik", "internet", "kira", "maas", "pazarlama", "diger"];
function ExpenseModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [state, action, pending] = useActionState(addExpense, null);
  const [cat, setCat] = useState("tedarik_bar");
  const [method, setMethod] = useState("cash");
  const toast = useToast();
  const router = useRouter();
  const seen = useRef<unknown>(null);
  useEffect(() => {
    if (!state || state === seen.current) return;
    seen.current = state;
    if ("ok" in state && state.ok) { toast({ tone: "ok", text: state.ok }); router.refresh(); onClose(); }
  }, [state, toast, router, onClose]);
  return (
    <Modal open={open} onClose={onClose} title="Gider ekle" sub="Kasadan ya da hesaptan çıkan para" size="md" icon={<Calculator size={20} aria-hidden="true" />}>
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="category" value={cat} />
        <input type="hidden" name="method" value={method} />
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Tutar
          <span className="relative"><input name="amount" required inputMode="decimal" data-autofocus placeholder="0" className="h-16 w-full rounded-xl border border-line bg-white pl-4 pr-10 text-[30px] font-semibold tracking-tight outline-none focus:border-brand focus:ring-4 focus:ring-brand/10" /><span className="absolute right-4 top-1/2 -translate-y-1/2 text-[22px] font-semibold text-subtle">₺</span></span>
        </label>
        <div className="flex flex-col gap-1.5 text-[13px] font-semibold">Ne için?
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CATS.map((c) => <button type="button" key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={`min-h-10 rounded-full border px-3.5 text-[13.5px] font-semibold ${cat === c ? "border-brand bg-brand text-white" : "border-line bg-white text-muted hover:text-ink"}`}>{EXPENSE[c]}</button>)}
          </div>
        </div>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Açıklama<input name="description" required placeholder="Örn. 2 kg filtre kahve, Ankara Kahve" className={inputCls} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 text-[13px] font-semibold">Ödeme
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-soft p-1">
              {([["cash", "Nakit"], ["card", "Kart"], ["transfer", "Havale"]] as const).map(([k, l]) => <button type="button" key={k} onClick={() => setMethod(k)} aria-pressed={method === k} className={`min-h-10 rounded-lg text-[14px] font-semibold ${method === k ? "bg-white text-ink shadow-card" : "text-muted"}`}>{l}</button>)}
            </div>
          </div>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Tarih<input type="date" name="paid_on" defaultValue={todayISO()} className={inputCls} /></label>
        </div>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Fatura / fiş no<input name="document_no" placeholder="İsteğe bağlı" className={inputCls} /></label>
        {state && "error" in state && state.error && <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{state.error}</p>}
        <div className="flex justify-end gap-2 border-t border-soft pt-4"><Button type="button" onClick={onClose}>Vazgeç</Button><Button variant="primary" disabled={pending} className="min-h-11 px-5">{pending ? "Kaydediliyor…" : "Gideri kaydet"}</Button></div>
        <p className="text-[12px] text-subtle">Tedarikçi seçmek ya da tekrarlayan gider tanımlamak için <Link href="/giderler" onClick={onClose} className="font-semibold text-brand">Giderler</Link> sayfasını kullanın.</p>
      </form>
    </Modal>
  );
}
