"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, CalendarDays, Clock, CreditCard, Lock, Package, Pencil, Percent, Plus, Snowflake, Ticket, Trophy, Users, DoorClosed, Layers, type LucideIcon } from "lucide-react";
import { Modal, Stepper, Switch, useToast } from "@/components/overlay";
import { Alert, Button, Empty, inputCls } from "@/components/ui";
import { tl } from "@/lib/format";
import { savePackage, togglePackage, removePackage, movePackage } from "./actions";

export type Pkg = { id: string; code: string; name: string; kind: string; price: number; member_price: number | null; duration_days: number | null; freeze_days: number; discountable: boolean; max_installments: number; on_sale: boolean; sold: number; system: boolean };

export const KIND: Record<string, { l: string; sub: string; icon: LucideIcon; tone: string }> = {
  membership: { l: "Üyelik", sub: "Belirli gün boyunca sınırsız giriş", icon: Users, tone: "bg-brand-tint text-brand" },
  single_entry: { l: "Giriş / kart", sub: "Tek giriş ya da 10'lu kart", icon: Ticket, tone: "bg-[#FFF6CC] text-[#7A5D00]" },
  club: { l: "Deneme kulübü", sub: "Sezonluk deneme sınavları", icon: Trophy, tone: "bg-violet-tint text-violet" },
  combo: { l: "Kombine", sub: "Üyelik ve kulüp birlikte", icon: Layers, tone: "bg-ok-tint text-ok" },
  locker: { l: "Dolap", sub: "Kişisel dolap kiralama", icon: DoorClosed, tone: "bg-soft text-muted" },
  room_hourly: { l: "Oda (saatlik)", sub: "Kapsül ve Rota odası saatlik kiralama", icon: Clock, tone: "bg-soft text-muted" },
};
const TABS = [["", "Tümü"], ["membership", "Üyelik"], ["single_entry", "Giriş"], ["club", "Kulüp"], ["other", "Diğer"]] as const;
const inTab = (t: string, k: string) => !t || (t === "other" ? ["combo", "locker", "room_hourly"].includes(k) : k === t);
const durText = (d: number | null) => !d ? "Süresiz" : d === 1 ? "1 gün" : d % 365 === 0 ? `${d / 365} yıl` : d % 30 === 0 ? `${d / 30} ay` : `${d} gün`;

export function PackagesBoard({ pkgs, admin }: { pkgs: Pkg[]; admin: boolean }) {
  const [tab, setTab] = useState<string>("");
  const [edit, setEdit] = useState<Pkg | "new" | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const list = useMemo(() => pkgs.filter((p) => inTab(tab, p.kind)), [pkgs, tab]);
  const count = (t: string) => pkgs.filter((p) => inTab(t, p.kind)).length;
  const toggle = (p: Pkg) => start(async () => { const r = await togglePackage(p.id, !p.on_sale); toast(r.error ? { tone: "error", text: r.error } : { tone: "ok", text: r.ok! }); router.refresh(); });
  const move = (p: Pkg, dir: number) => start(async () => { const f = new FormData(); f.set("id", p.id); f.set("dir", String(dir)); await movePackage(f); router.refresh(); });
  const onSale = pkgs.filter((p) => p.on_sale).length;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-white p-1 shadow-card" aria-label="Paket türü">
          {TABS.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k} className={`flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-[13.5px] font-semibold transition-colors ${tab === k ? "bg-night text-white" : "text-muted hover:bg-soft hover:text-ink"}`}>
              {l}<span className={`tnum rounded-md px-1.5 text-[11px] ${tab === k ? "bg-white/15" : "bg-soft"}`}>{count(k)}</span>
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="text-[13px] text-subtle">{onSale} paket satışta</span>
          {admin && <Button variant="primary" icon={Plus} onClick={() => setEdit("new")}>Yeni paket</Button>}
        </div>
      </div>

      {list.length === 0 ? <Empty icon={Package} title="Bu türde paket yok" /> : (
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(290px,1fr))]">
          {list.map((p) => {
            const k = KIND[p.kind] ?? KIND.locker;
            const i = pkgs.indexOf(p);
            const perDay = p.duration_days && p.duration_days > 1 ? Math.round(p.price / p.duration_days) : null;
            return (
              <article key={p.id} className={`group relative flex flex-col gap-4 rounded-2xl border bg-white p-5 shadow-card transition ${p.on_sale ? "border-line" : "border-dashed border-line opacity-75"}`}>
                <header className="flex items-start gap-3">
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${k.tone}`}><k.icon size={19} aria-hidden="true" /></span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <h3 className="flex items-center gap-1.5 truncate text-[16px] font-semibold">{p.name}{p.system && <Lock size={13} className="shrink-0 text-subtle" aria-label="Sistem paketi" />}</h3>
                    <span className="text-[12.5px] text-subtle">{k.l}</span>
                  </div>
                  {admin && (
                    <span className="flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
                      <button onClick={() => move(p, -1)} disabled={pending || i === 0} aria-label="Öne al" className="flex size-8 items-center justify-center rounded-lg text-subtle hover:bg-soft hover:text-ink disabled:opacity-30"><ArrowUp size={15} /></button>
                      <button onClick={() => move(p, 1)} disabled={pending || i === pkgs.length - 1} aria-label="Geriye al" className="flex size-8 items-center justify-center rounded-lg text-subtle hover:bg-soft hover:text-ink disabled:opacity-30"><ArrowDown size={15} /></button>
                    </span>
                  )}
                </header>
                <div className="flex items-baseline gap-2">
                  <span className="tnum text-[30px] font-semibold leading-none tracking-tight">{tl(p.price)}</span>
                  {p.member_price != null && <span className="text-[13px] text-muted">üyeye {tl(p.member_price)}</span>}
                </div>
                <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-[13px] text-muted">
                  <li className="flex items-center gap-1.5"><CalendarDays size={14} aria-hidden="true" />{durText(p.duration_days)}{perDay ? <span className="text-subtle">· günü {perDay} ₺</span> : null}</li>
                  <li className="flex items-center gap-1.5"><Snowflake size={14} aria-hidden="true" />{p.freeze_days ? `${p.freeze_days} gün dondurma` : "Dondurma yok"}</li>
                  <li className="flex items-center gap-1.5"><CreditCard size={14} aria-hidden="true" />{p.max_installments > 1 ? `${p.max_installments} taksit` : "Peşin"}</li>
                  <li className="flex items-center gap-1.5"><Percent size={14} aria-hidden="true" />{p.discountable ? "İndirim uygulanır" : "İndirimsiz"}</li>
                </ul>
                <footer className="mt-auto flex items-center justify-between gap-3 border-t border-soft pt-3.5">
                  <button onClick={() => admin && toggle(p)} disabled={!admin || pending} className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[12.5px] font-semibold ${p.on_sale ? "bg-ok-tint text-ok" : "bg-soft text-muted"} ${admin ? "hover:brightness-95" : ""}`} title={admin ? "Satış durumunu değiştir" : undefined}>
                    <span className={`size-1.5 rounded-full ${p.on_sale ? "bg-ok" : "bg-subtle"}`} aria-hidden="true" />{p.on_sale ? "Satışta" : "Satışta değil"}
                  </button>
                  <span className="tnum text-[12.5px] text-subtle">{p.sold} satış</span>
                  {admin && <Button icon={Pencil} onClick={() => setEdit(p)} className="min-h-9 px-3 text-[13px]">Düzenle</Button>}
                </footer>
              </article>
            );
          })}
        </div>
      )}
      <PackageEditor key={edit === "new" ? "new" : edit?.id ?? "none"} p={edit} onClose={() => setEdit(null)} />
    </>
  );
}

const DURS = [1, 30, 90, 180, 365];

function PackageEditor({ p, onClose }: { p: Pkg | "new" | null; onClose: () => void }) {
  const cur = p && p !== "new" ? p : null;
  const [name, setName] = useState(cur?.name ?? "");
  const [kind, setKind] = useState(cur?.kind ?? "membership");
  const [price, setPrice] = useState(cur ? String(cur.price) : "");
  const [member, setMember] = useState(cur?.member_price != null ? String(cur.member_price) : "");
  const [dur, setDur] = useState<number | null>(cur ? cur.duration_days : 30);
  const [freeze, setFreeze] = useState(cur?.freeze_days ?? 7);
  const [inst, setInst] = useState(cur?.max_installments ?? 1);
  const [disc, setDisc] = useState(cur?.discountable ?? true);
  const [sale, setSale] = useState(cur?.on_sale ?? true);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [confirmDel, setConfirmDel] = useState(false);
  const toast = useToast();
  const router = useRouter();
  const num = (s: string) => Number(s.replace(",", ".")) || 0;
  const perDay = dur && dur > 1 && num(price) ? Math.round(num(price) / dur) : null;
  const k = KIND[kind];

  const save = () => start(async () => {
    setErr(null);
    const f = new FormData();
    if (cur) f.set("id", cur.id);
    f.set("name", name); f.set("kind", kind); f.set("price", price); f.set("member_price", member);
    f.set("duration_days", dur == null ? "" : String(dur)); f.set("freeze_days", String(freeze)); f.set("max_installments", String(inst));
    if (disc) f.set("discountable", "on"); if (sale) f.set("on_sale", "on");
    const r = await savePackage(null, f);
    if (r?.error) { setErr(r.error); return; }
    toast({ tone: "ok", text: r?.ok ?? "Kaydedildi." }); router.refresh(); onClose();
  });
  const del = () => start(async () => {
    if (!cur) return;
    const r = await removePackage(cur.id);
    if (r.error) { setErr(r.error); return; }
    toast({ tone: "ok", text: r.ok! }); router.refresh(); onClose();
  });

  return (
    <Modal open={!!p} onClose={onClose} size="xl" title={cur ? `${cur.name} paketini düzenle` : "Yeni paket"}
      sub={cur ? "Fiyat değişikliği daha önce satılmış paketleri etkilemez." : "Kasada ve paket satışında hemen görünür."}
      icon={<Package size={20} aria-hidden="true" />}
      footer={<>
        {cur && !cur.system && (confirmDel
          ? <span className="mr-auto flex items-center gap-2 text-[13px]"><span className="text-bad">{cur.sold ? "Satıştan kaldırılsın mı?" : "Kalıcı olarak silinsin mi?"}</span><Button variant="danger" onClick={del} disabled={pending} className="min-h-9">Evet</Button><Button onClick={() => setConfirmDel(false)} className="min-h-9">Hayır</Button></span>
          : <Button variant="danger" onClick={() => setConfirmDel(true)} className="mr-auto">{cur.sold ? "Satıştan kaldır" : "Paketi sil"}</Button>)}
        <Button onClick={onClose}>Vazgeç</Button>
        <Button variant="primary" onClick={save} disabled={pending || name.trim().length < 2 || price === ""} className="min-w-32">{pending ? "Kaydediliyor…" : cur ? "Değişiklikleri kaydet" : "Paketi oluştur"}</Button>
      </>}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex flex-col gap-6">
          <Section n={1} title="Paket türü">
            <div className="grid gap-2 sm:grid-cols-3">
              {Object.entries(KIND).map(([key, v]) => (
                <button key={key} type="button" onClick={() => { setKind(key); if (key === "single_entry") { setDur(1); setFreeze(0); } if (key === "club") setDur(null); }}
                  aria-pressed={kind === key} disabled={!!cur?.system}
                  className={`flex items-start gap-2.5 rounded-xl border-2 p-3 text-left transition disabled:opacity-60 ${kind === key ? "border-brand bg-brand-tint/50" : "border-line bg-white hover:border-[#CBD5FF]"}`}>
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${v.tone}`}><v.icon size={16} aria-hidden="true" /></span>
                  <span className="flex flex-col"><span className="text-[13.5px] font-semibold">{v.l}</span><span className="text-[11.5px] leading-snug text-subtle">{v.sub}</span></span>
                </button>
              ))}
            </div>
          </Section>

          <Section n={2} title="Ad ve fiyat">
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Paket adı<input value={name} onChange={(e) => setName(e.target.value)} data-autofocus placeholder="Örn. Aylık, 3 aylık, Sınav dönemi" className={inputCls + " min-h-11 text-[15px]"} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <Money label="Satış fiyatı" value={price} onChange={setPrice} big />
              <Money label="Üye fiyatı" hint="Boşsa herkese aynı fiyat" value={member} onChange={setMember} />
            </div>
          </Section>

          <Section n={3} title="Süre ve haklar">
            <div className="flex flex-col gap-1.5 text-[13px] font-semibold">Geçerlilik süresi
              <div className="flex flex-wrap gap-1.5">
                {DURS.map((d) => <Chip key={d} on={dur === d} onClick={() => setDur(d)}>{durText(d)}</Chip>)}
                <Chip on={dur == null} onClick={() => setDur(null)}>Süresiz / sezon</Chip>
                <input inputMode="numeric" value={dur ?? ""} onChange={(e) => setDur(e.target.value ? Number(e.target.value.replace(/\D/g, "")) : null)} placeholder="Gün" aria-label="Özel gün sayısı" className={inputCls + " !w-28"} />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Dondurma hakkı<Stepper name="freeze" value={freeze} onChange={setFreeze} max={120} suffix="gün" /></label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">En fazla taksit<Stepper name="inst" value={inst} onChange={setInst} min={1} max={12} suffix={inst === 1 ? "peşin" : "taksit"} /></label>
            </div>
          </Section>

          <Section n={4} title="Kurallar">
            <div className="flex flex-col divide-y divide-soft rounded-xl border border-line bg-white px-4 py-1">
              <Switch checked={disc} onChange={setDisc} label="İndirim uygulanabilir" sub="Açılış, kardeş, kurum gibi indirim kodları bu pakette kullanılabilir." />
              <Switch checked={sale} onChange={setSale} label="Satışta" sub="Kapalıysa kasada ve paket satışında görünmez; mevcut üyelikler etkilenmez." />
            </div>
          </Section>
          {err && <Alert tone="error">{err}</Alert>}
        </div>

        {/* Canlı önizleme */}
        <aside className="flex flex-col gap-3 lg:sticky lg:top-0">
          <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-subtle">Satış ekranında</span>
          <div className="flex flex-col gap-1.5 rounded-xl border-2 border-brand bg-brand-tint/60 p-4">
            <span className="flex items-center justify-between text-[15px] font-semibold">{name || "Paket adı"}<span className="size-4 rounded-full border-[5px] border-brand bg-white" aria-hidden="true" /></span>
            <span className="tnum text-[24px] font-semibold tracking-tight text-brand">{price ? tl(num(price)) : "— ₺"}</span>
            <span className="text-[12.5px] text-subtle">{durText(dur)}{perDay ? ` · günü ${perDay} ₺` : ""}{freeze ? ` · ${freeze} gün dondurma` : ""}</span>
          </div>
          <dl className="flex flex-col gap-2 rounded-xl border border-line bg-white p-4 text-[13px]">
            {[["Tür", k?.l], ["Üye fiyatı", member ? tl(num(member)) : "Aynı"], ["Ödeme", inst > 1 ? `En fazla ${inst} taksit` : "Peşin"], ["İndirim", disc ? "Uygulanabilir" : "Yok"], ["Durum", sale ? "Satışta" : "Kapalı"]].map(([a, b]) => (
              <div key={a} className="flex justify-between gap-3"><dt className="text-muted">{a}</dt><dd className="text-right font-semibold">{b}</dd></div>
            ))}
          </dl>
          {cur && <p className="text-[12px] text-subtle">Kod: <code>{cur.code}</code> · {cur.sold} satış{cur.system ? " · sistem paketi, türü değiştirilemez ve silinemez" : ""}</p>}
        </aside>
      </div>
    </Modal>
  );
}

export function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 text-[14.5px] font-semibold"><span className="flex size-6 items-center justify-center rounded-full bg-night text-[11.5px] font-bold text-white">{n}</span>{title}</h3>
      {children}
    </section>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} aria-pressed={on} className={`min-h-10 rounded-full border px-3.5 text-[13.5px] font-semibold transition-colors ${on ? "border-brand bg-brand text-white" : "border-line bg-white text-muted hover:text-ink"}`}>{children}</button>;
}

export function Money({ label, hint, value, onChange, big }: { label: string; hint?: string; value: string; onChange: (v: string) => void; big?: boolean }) {
  return (
    <label className="flex flex-col gap-1.5 text-[13px] font-semibold">{label}
      <span className="relative">
        <input inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))} placeholder="0"
          className={`w-full rounded-xl border border-line bg-white pl-3.5 pr-9 font-semibold tracking-tight outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 ${big ? "h-14 text-[24px]" : "h-14 text-[18px]"}`} />
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[16px] font-semibold text-subtle">₺</span>
      </span>
      {hint && <span className="text-[12px] font-normal text-subtle">{hint}</span>}
    </label>
  );
}
