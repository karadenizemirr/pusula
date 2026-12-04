"use client";
import { useMemo, useState, useTransition } from "react";
import { Check, Copy, FilePlus2, MessageCircle, Save, Send, Trash2 } from "lucide-react";
import { createTemplate, deleteTemplate, logMessage, saveTemplate } from "./actions";
import { Alert, Button } from "@/components/ui";
import { MemberLink } from "@/components/quick";

export type Recipient = { key: string; member_id?: string | null; lead_id?: string | null; name: string; phone: string; vars: Record<string, string>; last?: string | null; detail: string };
type Tpl = { id: string; name: string; body: string };

const fill = (t: string, r: Recipient) => t.replace(/\{(\w+)\}/g, (_, k) => (k === "ad" ? r.name.split(" ")[0] : r.vars[k] ?? `{${k}}`));
const wa = (phone: string, text: string) => `https://wa.me/90${phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(text)}`;

export function Composer({ segment, recipients, templates, initialTpl }: { segment: string; recipients: Recipient[]; templates: Tpl[]; initialTpl?: string }) {
  const [tplId, setTplId] = useState<string>(initialTpl ?? templates[0]?.id ?? "");
  const tpl = templates.find((t) => t.id === tplId);
  const [body, setBody] = useState(tpl?.body ?? "");
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const next = useMemo(() => recipients.find((r) => !sent.has(r.key)), [recipients, sent]);

  const send = (r: Recipient) => {
    const text = fill(body, r);
    window.open(wa(r.phone, text), "_blank", "noopener");
    setSent((s) => new Set(s).add(r.key));
    start(async () => { const res = await logMessage({ member_id: r.member_id, lead_id: r.lead_id, segment, body: text }); if (!res.ok) setMsg(res.error ?? null); });
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[400px_minmax(0,1fr)]">
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 shadow-card lg:sticky lg:top-24">
        <h2 className="text-[15px] font-semibold">Mesaj şablonu</h2>
        <select value={tplId} onChange={(e) => { setTplId(e.target.value); setBody(templates.find((t) => t.id === e.target.value)?.body ?? ""); }} aria-label="Şablon" className="h-10 rounded-xl border border-line px-3 text-[14px]">
          {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <label className="sr-only" htmlFor="body">Mesaj</label>
        <textarea id="body" rows={7} value={body} onChange={(e) => setBody(e.target.value)} className="rounded-xl border border-line p-3 text-[14px] leading-relaxed outline-none focus:border-brand" />
        <p className="text-[12px] text-subtle">Değişkenler: {"{ad}"} {"{paket}"} {"{bitis}"} {"{gun}"} {"{son}"} {"{tutar}"}. Her alıcı için otomatik doldurulur.</p>
        {recipients[0] && <div className="rounded-xl bg-[#ECF8EF] p-3 text-[13px] leading-relaxed text-[#1E4620]"><b className="block pb-1 text-[11.5px] uppercase tracking-wider text-[#3B6E3F]">Önizleme · {recipients[0].name}</b>{fill(body, recipients[0])}</div>}
        <div className="flex flex-wrap gap-2">
          {tpl && body !== tpl.body && <Button icon={Save} onClick={() => start(async () => { await saveTemplate(tpl.id, body); setMsg("Şablon kaydedildi."); })}>Şablonu kaydet</Button>}
          <Button icon={FilePlus2} onClick={() => { const n = window.prompt("Yeni şablonun adı:"); if (n) start(async () => { const r = await createTemplate(n, segment, body); if (r.ok && r.id) { setTplId(r.id); setMsg("Yeni şablon kaydedildi."); } }); }}>Yeni şablon olarak kaydet</Button>
          {tpl && <Button icon={Trash2} variant="danger" onClick={() => { if (window.confirm(`“${tpl.name}” şablonu silinsin mi?`)) start(async () => { await deleteTemplate(tpl.id); setMsg("Şablon silindi."); setTplId(templates.find((t) => t.id !== tpl.id)?.id ?? ""); }); }}>Şablonu sil</Button>}
          <Button icon={Copy} onClick={() => { navigator.clipboard.writeText(recipients.map((r) => r.phone).join("\n")); setMsg("Telefonlar panoya kopyalandı."); }}>Numaraları kopyala</Button>
        </div>
        {msg && <Alert tone="ok">{msg}</Alert>}
        <Button variant="primary" icon={Send} disabled={!next || pending} onClick={() => next && send(next)} className="min-h-12">{next ? `Sıradakine gönder · ${next.name}` : "Hepsine gönderildi"}</Button>
        <p className="text-[12px] text-subtle">WhatsApp her kişi için ayrı sekmede açılır; gönder tuşuna basıp bu sekmeye dönün. Gönderimler üyenin kaydına işlenir. {sent.size}/{recipients.length} gönderildi.</p>
      </section>
      <section className="flex flex-col divide-y divide-soft overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        {recipients.map((r) => (
          <div key={r.key} className={`flex flex-wrap items-center gap-3 px-5 py-3 ${sent.has(r.key) ? "bg-ok-tint/30" : ""}`}>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="text-[14.5px] font-semibold">{r.member_id ? <MemberLink id={r.member_id} className="hover:text-brand">{r.name}</MemberLink> : r.name}</span>
              <span className="text-[12.5px] text-muted">{r.detail}{r.last ? ` · son mesaj ${r.last}` : ""}</span>
            </div>
            {sent.has(r.key) ? <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ok"><Check size={14} aria-hidden="true" />Gönderildi</span>
              : <button onClick={() => send(r)} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-[13px] font-semibold text-white hover:brightness-95"><MessageCircle size={15} aria-hidden="true" />WhatsApp</button>}
          </div>
        ))}
        {!recipients.length && <p className="px-5 py-10 text-center text-[14px] text-muted">Bu listede kimse yok.</p>}
      </section>
    </div>
  );
}
