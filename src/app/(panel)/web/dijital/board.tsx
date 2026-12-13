"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Trash, Upload, Laptop } from "lucide-react";
import { Modal, Switch, useToast } from "@/components/overlay";
import { Alert, Button, Empty, inputCls } from "@/components/ui";
import { tl } from "@/lib/format";
import { deleteDigital, moveDigital, saveDigital } from "./actions";

export type Digital = { id: string; slug: string; name: string; tagline: string | null; description: string | null; logo_url: string | null; color: string; audience: string[]; features: string[]; price: number | null; price_note: string | null; website: string | null; active: boolean };

function Mark({ d, size = 56 }: { d: Pick<Digital, "name" | "logo_url" | "color">; size?: number }) {
  return d.logo_url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={d.logo_url} alt={d.name} style={{ height: size }} className="w-auto max-w-[160px] object-contain" />
    : <span style={{ height: size, background: d.color }} className="flex items-center rounded-xl px-4 text-[17px] font-bold text-white">{d.name}</span>;
}

export function DigitalBoard({ items }: { items: Digital[] }) {
  const [edit, setEdit] = useState<Digital | "new" | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const run = (p: Promise<{ ok: string } | { error: string }>) => start(async () => { const r = await p; if ("error" in r) toast({ tone: "error", text: r.error }); else if (r.ok) toast({ tone: "ok", text: r.ok }); router.refresh(); });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[640px] text-[14px] text-muted">Sitede “Dijital paketler” sayfasında ve ana sayfada görünür. Talep formundan gelen öğrenciler <b>Ön kayıtlar</b>a ürün adıyla düşer.</p>
        <Button variant="primary" icon={Plus} onClick={() => setEdit("new")}>Yeni ürün</Button>
      </div>
      {items.length === 0 && <section className="rounded-2xl border border-line bg-white shadow-card"><Empty icon={Laptop} title="Ürün yok">Satışını yaptığınız dijital eğitim paketlerini ekleyin.</Empty></section>}
      <div className="grid gap-4 lg:grid-cols-2">
        {items.map((d, i) => (
          <article key={d.id} className={`rise lift flex flex-col gap-4 overflow-hidden rounded-2xl border border-line bg-white shadow-card ${d.active ? "" : "opacity-60"}`}>
            <div className="h-1.5" style={{ background: d.color }} />
            <div className="flex items-start justify-between gap-3 px-5">
              <Mark d={d} size={44} />
              <div className="flex gap-1">
                <button onClick={() => run(moveDigital(d.id, -1))} disabled={pending || i === 0} aria-label="Yukarı" className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-soft disabled:opacity-30"><ArrowUp size={16} /></button>
                <button onClick={() => run(moveDigital(d.id, 1))} disabled={pending || i === items.length - 1} aria-label="Aşağı" className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-soft disabled:opacity-30"><ArrowDown size={16} /></button>
                <button onClick={() => setEdit(d)} aria-label="Düzenle" className="flex size-9 items-center justify-center rounded-lg text-muted hover:bg-soft"><Pencil size={16} /></button>
              </div>
            </div>
            <div className="flex flex-col gap-2 px-5">
              <h3 className="text-[17px] font-semibold">{d.name}{!d.active && <span className="ml-2 rounded-md bg-soft px-1.5 py-0.5 text-[11px] text-muted">Gizli</span>}</h3>
              {d.tagline && <p className="text-[14px] text-muted">{d.tagline}</p>}
              <div className="flex flex-wrap gap-1.5">{d.audience.map((a) => <span key={a} className="rounded-md px-2 py-0.5 text-[12px] font-semibold" style={{ background: d.color + "14", color: d.color }}>{a}</span>)}</div>
            </div>
            <div className="mt-auto flex items-center justify-between border-t border-soft px-5 py-3 text-[13.5px]">
              <span className="font-semibold">{d.price != null ? tl(d.price) : d.price_note ?? "Fiyat yok"}</span>
              <span className="text-subtle">{d.features.length} özellik{!d.logo_url && " · logo yüklenmedi"}</span>
            </div>
          </article>
        ))}
      </div>
      <Editor key={edit === "new" ? "new" : edit?.id ?? "none"} d={edit} onClose={() => setEdit(null)} onDelete={(id) => { setEdit(null); run(deleteDigital(id)); }} />
    </>
  );
}

function Editor({ d, onClose, onDelete }: { d: Digital | "new" | null; onClose: () => void; onDelete: (id: string) => void }) {
  const cur = d && d !== "new" ? d : null;
  const [preview, setPreview] = useState<string | null>(cur?.logo_url ?? null);
  const [removed, setRemoved] = useState(false);
  const [color, setColor] = useState(cur?.color ?? "#2F5BFF");
  const [name, setName] = useState(cur?.name ?? "");
  const [active, setActive] = useState(cur?.active ?? true);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const toast = useToast();
  const submit = (f: FormData) => start(async () => {
    if (cur) f.set("id", cur.id);
    if (removed) f.set("remove_logo", "1");
    if (active) f.set("active", "on"); else f.delete("active");
    const r = await saveDigital(f);
    if ("error" in r) { setErr(r.error); return; }
    toast({ tone: "ok", text: r.ok }); router.refresh(); onClose();
  });
  return (
    <Modal open={!!d} onClose={onClose} size="lg" title={cur ? cur.name : "Yeni dijital paket"} sub="Logo, açıklama ve öne çıkan özellikler sitede böyle listelenir" icon={<Laptop size={20} aria-hidden="true" />}
      footer={<>
        {cur && (confirm ? <span className="mr-auto flex items-center gap-2 text-[13px]"><span className="text-bad">Silinsin mi?</span><Button variant="danger" onClick={() => onDelete(cur.id)} className="min-h-9">Evet</Button><Button onClick={() => setConfirm(false)} className="min-h-9">Hayır</Button></span> : <Button variant="danger" icon={Trash} onClick={() => setConfirm(true)} className="mr-auto">Sil</Button>)}
        <Button onClick={onClose}>Vazgeç</Button>
        <Button variant="primary" type="submit" form="dp-form" disabled={pending} className="min-w-28">{pending ? "Kaydediliyor…" : "Kaydet"}</Button>
      </>}>
      <form id="dp-form" action={submit} className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start gap-4">
          <label className="flex h-24 w-44 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-line bg-white p-2 hover:border-brand/50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {preview && !removed ? <img src={preview} alt="Logo önizleme" className="max-h-full max-w-full object-contain" /> : <span className="flex flex-col items-center gap-1 text-[12px] font-semibold text-subtle"><Upload size={18} aria-hidden="true" />Resmî logoyu yükle</span>}
            <input type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setPreview(URL.createObjectURL(f)); setRemoved(false); } }} />
          </label>
          <div className="flex min-w-[220px] flex-1 flex-col gap-2 text-[12.5px] text-subtle">
            <span>Firmanın verdiği logo dosyasını kullanın (PNG/SVG, şeffaf zemin, en fazla 2 MB). Logo yoksa sitede ürün adı renkli bir etiketle yazılır.</span>
            {preview && !removed && <button type="button" onClick={() => setRemoved(true)} className="self-start font-semibold text-bad">Logoyu kaldır</button>}
            <label className="flex items-center gap-2 font-semibold text-ink">Marka rengi<input type="color" name="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-14 cursor-pointer rounded-lg border border-line" /><span className="tnum font-normal text-subtle">{color}</span></label>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Ürün adı<input name="name" value={name} onChange={(e) => setName(e.target.value)} required data-autofocus className={inputCls} /></label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Kitle<input name="audience" defaultValue={cur?.audience.join(", ") ?? ""} placeholder="YKS, LGS, 4-11. sınıf" className={inputCls} /><span className="text-[12px] font-normal text-subtle">Virgülle ayırın</span></label>
        </div>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Kısa tanım<input name="tagline" defaultValue={cur?.tagline ?? ""} placeholder="Tek cümle: ne işe yarar?" className={inputCls} /></label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Açıklama<textarea name="description" defaultValue={cur?.description ?? ""} rows={3} className={inputCls + " py-2.5"} /></label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Öne çıkanlar<textarea name="features" defaultValue={cur?.features.join("\n") ?? ""} rows={5} placeholder={"Her satıra bir madde"} className={inputCls + " py-2.5"} /></label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Fiyat (₺)<input name="price" inputMode="decimal" defaultValue={cur?.price ?? ""} placeholder="Boş: fiyat gizli" className={inputCls} /></label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Fiyat notu<input name="price_note" defaultValue={cur?.price_note ?? ""} placeholder="Örn. yıllık · 12 taksit" className={inputCls} /></label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Ürün sitesi<input name="website" defaultValue={cur?.website ?? ""} className={inputCls} /></label>
        </div>
        <input type="hidden" name="slug" defaultValue={cur?.slug ?? ""} />
        <div className="rounded-xl border border-line px-4 py-1"><Switch checked={active} onChange={setActive} label="Sitede göster" /></div>
        {cur?.website && <a href={cur.website} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 self-start text-[13px] font-semibold text-brand"><ExternalLink size={14} />Ürün sitesini aç</a>}
        {err && <Alert tone="error">{err}</Alert>}
      </form>
    </Modal>
  );
}
