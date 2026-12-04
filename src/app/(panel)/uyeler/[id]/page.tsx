import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { ArrowDownLeft, CalendarCheck2, Download, MessageCircle, NotebookPen, Printer, Receipt, ShoppingBasket, Snowflake, Ticket, TriangleRight, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Alert, Avatar, Badge, Button, Card, CardTitle, LinkButton, inputCls } from "@/components/ui";
import { PayForm } from "@/components/pay-form";
import { date, initials, time, tl, payLabel, todayISO, addDays } from "@/lib/format";
import { waLink } from "@/lib/ops";
import { addNote, endFreeze, forgetMember, freeze, reissueQr, updateMember } from "../actions";
import { ConfirmButton } from "@/components/confirm-button";
import { currentStaff } from "@/lib/auth";
import { RefundForm } from "./refund-form";
import { QuickTrigger } from "@/components/quick";

export const dynamic = "force-dynamic";
type Ev = { at: string; icon: typeof Ticket; tone: string; title: string; sub?: string };

export default async function UyeDetay({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ hata?: string; satis?: string }> }) {
  const { id } = await params;
  const { hata, satis } = await searchParams;
  const supabase = await createClient();
  const { data: m } = await supabase.from("member_overview").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();
  const today = todayISO();
  const [{ data: visits }, { data: sales }, { data: notes }, { data: ads }, me] = await Promise.all([
    supabase.from("visits").select("id, checked_in_at, checked_out_at, hall").eq("member_id", id).order("checked_in_at", { ascending: false }).limit(200),
    supabase.from("memberships").select("id, total, list_price, discount_pct, payment, installments, pos_receipt_no, starts_on, ends_on, status, created_at, refund_amount, refunded_at, freeze_days_left, packages(name, kind), payment_plans(id, seq, due_on, amount, paid_at, paid_method), freezes(id, starts_on, ends_on, status, created_at)").eq("member_id", id).order("created_at", { ascending: false }),
    supabase.from("member_notes").select("id, kind, body, created_at, staff(full_name)").eq("member_id", id).order("created_at", { ascending: false }),
    supabase.from("sales").select("id, receipt_no, total, created_at, status, sale_items(name, qty)").eq("member_id", id).order("created_at", { ascending: false }).limit(30),
    currentStaff(),
  ]);
  type Sale = NonNullable<typeof sales>[number];
  const pname = (s: Sale) => (s.packages as unknown as { name: string } | null)?.name ?? "";
  const cur = sales?.find((s) => s.id === m.membership_id);
  const admin = me?.role === "admin";
  const open = visits?.find((v) => !v.checked_out_at);
  const qrText = "P:" + m.qr_secret;
  const qr = await QRCode.toDataURL(qrText, { margin: 1, width: 240 });

  // istatistik
  const mins = (v: { checked_in_at: string; checked_out_at: string | null }) => ((v.checked_out_at ? new Date(v.checked_out_at) : new Date()).getTime() - new Date(v.checked_in_at).getTime()) / 6e4;
  const since = (d: number) => (visits ?? []).filter((v) => new Date(v.checked_in_at) > new Date(Date.now() - d * 864e5));
  const v30 = since(30); const week = since(7).reduce((a, v) => a + mins(v), 0);
  const avg = v30.length ? v30.reduce((a, v) => a + mins(v), 0) / v30.length : 0;
  const spent = (sales ?? []).filter((s) => s.status !== "refunded").reduce((a, s) => a + Number(s.total), 0) + (ads ?? []).filter((a) => a.status === "completed").reduce((x, a) => x + Number(a.total), 0);
  const hm = (n: number) => `${Math.floor(n / 60)} sa ${Math.round(n % 60)} dk`;
  const days7 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const dayMins = days7.map((d) => (visits ?? []).filter((v) => new Date(v.checked_in_at).toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }) === d).reduce((a, v) => a + mins(v), 0));
  const maxDay = Math.max(60, ...dayMins);

  // zaman çizelgesi
  const ev: Ev[] = [];
  ev.push({ at: m.created_at, icon: NotebookPen, tone: "bg-soft text-muted", title: "Kayıt oluşturuldu", sub: `Üye no ${m.member_no}` });
  for (const v of (visits ?? []).slice(0, 40)) ev.push({ at: v.checked_in_at, icon: ArrowDownLeft, tone: "bg-brand-tint text-brand", title: `${v.hall === "odak" ? "Odak Salonu" : "Meydan"} girişi`, sub: v.checked_out_at ? `${time(v.checked_in_at)}–${time(v.checked_out_at)} · ${hm(mins(v))}` : `${time(v.checked_in_at)} · içeride` });
  for (const s of sales ?? []) {
    ev.push({ at: s.created_at, icon: Wallet, tone: "bg-ok-tint text-ok", title: `${pname(s)} satıldı · ${tl(s.total)}`, sub: `${payLabel[s.payment]}${s.installments > 1 ? ` · ${s.installments} taksit` : ""}${Number(s.discount_pct) ? ` · %${Number(s.discount_pct)} indirim` : ""}` });
    if (s.refunded_at) ev.push({ at: s.refunded_at, icon: TriangleRight, tone: "bg-bad-tint text-bad", title: `${pname(s)} iade edildi · ${tl(s.refund_amount)}` });
    for (const p of (s.payment_plans as unknown as { seq: number; amount: number; paid_at: string | null }[]) ?? []) if (p.paid_at) ev.push({ at: p.paid_at, icon: CalendarCheck2, tone: "bg-ok-tint text-ok", title: `${p.seq}. taksit tahsil edildi · ${tl(p.amount)}` });
    for (const f of (s.freezes as unknown as { starts_on: string; ends_on: string; status: string; created_at: string }[]) ?? []) ev.push({ at: f.created_at, icon: Snowflake, tone: "bg-violet-tint text-violet", title: `Dondurma ${f.status === "ended" ? "(erken bitirildi)" : f.status === "rejected" ? "(iptal)" : ""}`, sub: `${date(f.starts_on)} – ${date(f.ends_on)}` });
  }
  for (const a of ads ?? []) ev.push({ at: a.created_at, icon: ShoppingBasket, tone: "bg-[#FFF6CC] text-[#7A5D00]", title: `Adisyon #${a.receipt_no} · ${tl(a.total)}${a.status === "voided" ? " (iptal)" : ""}`, sub: ((a.sale_items as unknown as { name: string; qty: number }[]) ?? []).map((i) => i.name).join(", ") });
  for (const n of notes ?? []) ev.push({ at: n.created_at, icon: NotebookPen, tone: n.kind === "warning" ? "bg-bad-tint text-bad" : "bg-soft text-muted", title: n.kind === "warning" ? "Uyarı" : "Not", sub: n.body });
  ev.sort((a, b) => b.at.localeCompare(a.at));

  const plan = ((cur?.payment_plans as unknown as { id: string; seq: number; due_on: string; amount: number; paid_at: string | null; paid_method: string | null }[]) ?? []).sort((a, b) => a.seq - b.seq);
  const planPaid = plan.filter((p) => p.paid_at).reduce((a, p) => a + Number(p.amount), 0);
  const freezes = ((cur?.freezes as unknown as { id: string; starts_on: string; ends_on: string; status: string }[]) ?? []).filter((f) => f.status === "approved" && f.ends_on >= today);
  const refundable = admin ? (sales ?? []).filter((s) => s.status === "active" && s.ends_on >= today) : [];
  const quotes = await Promise.all(refundable.map(async (s) => (await supabase.rpc("refund_quote", { p_id: s.id })).data as { amount: number; paid: number; rule: string }));
  const first = m.full_name.split(" ")[0];
  const waCard = `Merhaba ${first}, Pusula'ya hoş geldin! Üye numaran: ${m.member_no}. Girişte kartındaki QR'ı ya da üye numaranı okutman yeterli. İyi çalışmalar!`;

  return (
    <>
      <Link href="/uyeler" className="text-[13px] font-medium text-subtle hover:text-ink print:hidden">← Üyeler</Link>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar text={initials(m.full_name)} size={64} tone={m.display_status === "Aday" ? "violet" : "blue"} />
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5"><h1 className="text-[26px] font-semibold tracking-tight">{m.full_name}</h1><Badge>{m.display_status}</Badge>{open && <Badge>İçeride</Badge>}</div>
            <span className="text-[14px] text-muted">Üye no {m.member_no} · {m.exam ?? "Sınav seçilmedi"} · Kayıt {date(m.created_at)}{m.last_visit_at ? ` · Son giriş ${date(m.last_visit_at, { day: "numeric", month: "short" })}` : ""}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-card hover:bg-soft" target="_blank" rel="noreferrer" href={waLink(m.phone)}><MessageCircle size={16} aria-hidden="true" />WhatsApp</a>
          <LinkButton href={`/kart/${m.id}`} icon={Printer}>Kart</LinkButton>
          {cur && <LinkButton href={`/belge/sozlesme/${cur.id}`} icon={Receipt}>Sözleşme</LinkButton>}
          <LinkButton href={`/belge/kvkk/${m.id}`} icon={NotebookPen}>KVKK formu</LinkButton>
          <QuickTrigger kind="sell" member={m.id} variant="primary" icon="wallet">{cur ? "Paket yenile" : "Paket sat"}</QuickTrigger>
        </div>
      </header>
      {hata && <Alert tone="error">{hata}</Alert>}
      {satis && <Alert tone="ok">Satış kaydedildi. Kartı yazdırabilir ya da QR&apos;ı WhatsApp&apos;tan gönderebilirsiniz.</Alert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Son 30 gün", `${v30.length} giriş`], ["Bu hafta", hm(week)], ["Ortalama oturum", v30.length ? hm(avg) : "—"], ["Toplam harcama", tl(spent)]].map(([k, v]) => (
          <Card key={k} className="gap-1.5"><span className="text-[13px] font-medium text-muted">{k}</span><span className="tnum text-[22px] font-semibold tracking-tight">{v}</span></Card>
        ))}
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="flex flex-col gap-4">
          {cur ? (
            <section className="relative flex flex-col gap-4 overflow-hidden rounded-2xl bg-brand p-5 text-white shadow-card">
              <svg viewBox="0 0 54 52" className="pointer-events-none absolute -right-10 -top-6 size-44 text-white/[0.07]" aria-hidden="true"><polygon fill="currentColor" points="27,0 54,52 36,52 27,32 18,52 0,52" /></svg>
              <div className="flex items-center justify-between"><span className="text-[12px] font-semibold tracking-[0.14em]">AKTİF ÜYELİK</span><span className="rounded-full bg-accent px-2.5 py-1 text-[12.5px] font-bold text-night">{m.package_name}</span></div>
              <div className="flex items-end justify-between gap-3">
                <div><div className="tnum text-[36px] font-semibold leading-none tracking-tight">{m.days_left} gün</div><div className="mt-1.5 text-[13.5px] text-white/80">kaldı · bitiş {date(m.ends_on, { day: "numeric", month: "long", year: "numeric" })}</div></div>
                <div className="text-right text-[13.5px] text-white/85">{tl(cur.total)}<br />{payLabel[cur.payment]}{cur.installments > 1 ? ` · ${cur.installments} taksit` : ""}</div>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(3, Math.min(100, 100 - ((m.days_left ?? 0) / Math.max(1, (new Date(cur.ends_on).getTime() - new Date(cur.starts_on).getTime()) / 864e5)) * 100))}%` }} /></div>
              <div className="flex justify-between text-[13.5px]"><span className="text-white/80">Kalan dondurma hakkı</span><b>{m.freeze_days_left} gün</b></div>
              {plan.length > 0 && <div className="flex justify-between text-[13.5px]"><span className="text-white/80">Taksit planı</span><b>{plan.filter((p) => p.paid_at).length}/{plan.length} ödendi · {tl(planPaid)}</b></div>}
            </section>
          ) : (
            <Card><CardTitle icon={Wallet} sub="Paket satarak üyeliği başlatın.">Aktif üyelik yok</CardTitle><div><QuickTrigger kind="sell" member={m.id} variant="primary">Paket sat</QuickTrigger></div></Card>
          )}

          <Card>
            <CardTitle sub="Son 14 gün, günlük çalışma süresi">Çalışma ritmi</CardTitle>
            <div className="flex h-24 items-end gap-1" role="img" aria-label="Son 14 gün çalışma süreleri">
              {dayMins.map((v, i) => <div key={i} title={`${date(days7[i], { day: "numeric", month: "short" })}: ${hm(v)}`} className={`flex-1 rounded-t ${i === 13 ? "bg-accent" : "bg-brand"}`} style={{ height: `${Math.max(3, (v / maxDay) * 100)}%`, opacity: v ? 1 : 0.15 }} />)}
            </div>
            <div className="flex justify-between text-[12px] text-subtle"><span>{date(days7[0], { day: "numeric", month: "short" })}</span><span>Bugün</span></div>
          </Card>

          <Card>
            <CardTitle sub="Girişte okutulur. Kart kaybolursa yenileyin.">Üye kartı ve QR</CardTitle>
            <div className="flex flex-wrap items-center gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`${m.full_name} QR kodu`} width={136} height={136} className="rounded-xl border border-line p-1.5" />
              <div className="flex flex-1 flex-col gap-2">
                <LinkButton href={`/kart/${m.id}`} icon={Printer}>Kartı yazdır</LinkButton>
                <a href={qr} download={`pusula-${m.member_no}-qr.png`} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-card hover:bg-soft"><Download size={16} aria-hidden="true" />QR indir</a>
                <a href={waLink(m.phone, waCard)} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-card hover:bg-soft"><MessageCircle size={16} aria-hidden="true" />Karşılama mesajı</a>
                <form action={reissueQr}><input type="hidden" name="member_id" value={m.id} /><Button variant="ghost" className="w-full">QR yenile (eski kart iptal olur)</Button></form>
              </div>
            </div>
            <p className="text-[12.5px] text-subtle">İndirdiğiniz QR görselini WhatsApp&apos;tan gönderebilirsiniz. Kart yenileme ücretini adisyondan &quot;Kart yenileme&quot; olarak alın. Bu kart {m.card_reissues} kez yenilendi.</p>
          </Card>

          <Card>
            <CardTitle>Bilgiler</CardTitle>
            {[["Telefon", m.phone], ["Veli telefonu", m.guardian_phone ?? "—"], ["Doğum yılı", m.birth_year ?? "—"], ["KVKK onayı", m.kvkk_accepted_at ? date(m.kvkk_accepted_at) : "Yok"], ["Sıralamada görünme", m.ranking_consent ? "İzin var" : "İzin yok"], ["Kaynak", m.source ?? "—"]].map(([k, v]) => (
              <div key={String(k)} className="flex justify-between border-b border-soft py-2 text-[14px] last:border-0"><span className="text-muted">{k}</span><span className="font-semibold">{v}</span></div>
            ))}
            <details>
              <summary className="cursor-pointer text-[14px] font-semibold text-brand">Bilgileri düzenle</summary>
              <form action={updateMember} className="mt-3 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="member_id" value={m.id} />
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Ad soyad<input name="full_name" defaultValue={m.full_name} className={inputCls} /></label>
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Telefon<input name="phone" defaultValue={m.phone} className={inputCls} /></label>
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Sınav<select name="exam" defaultValue={m.exam ?? ""} className={inputCls}><option value="">—</option>{["YKS", "LGS", "KPSS", "ALES", "DGS", "Diğer"].map((e) => <option key={e}>{e}</option>)}</select></label>
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Doğum yılı<input name="birth_year" defaultValue={m.birth_year ?? ""} className={inputCls} /></label>
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Veli telefonu<input name="guardian_phone" defaultValue={m.guardian_phone ?? ""} className={inputCls} /></label>
                <label className="flex items-center gap-2.5 text-[14px]"><input type="checkbox" name="ranking_consent" defaultChecked={m.ranking_consent} className="size-4 accent-brand" /> Sıralamada görünebilir</label>
                <div><Button variant="primary">Kaydet</Button></div>
              </form>
            </details>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          {plan.length > 0 && (
            <Card>
              <CardTitle icon={CalendarCheck2} sub={`${tl(planPaid)} / ${tl(cur?.total)} tahsil edildi`}>Taksit planı</CardTitle>
              <div className="flex flex-col divide-y divide-soft">
                {plan.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14px]">
                    <span className="tnum"><b>{p.seq}.</b> {date(p.due_on)} {!p.paid_at && p.due_on < today && <span className="ml-1 rounded-md bg-bad-tint px-1.5 py-0.5 text-[11.5px] font-semibold text-bad">gecikti</span>}</span>
                    <span className="tnum font-semibold">{tl(p.amount)}</span>
                    {p.paid_at ? <span className="text-[12.5px] font-semibold text-ok">{date(p.paid_at, { day: "numeric", month: "short" })} · {payLabel[p.paid_method ?? ""]}</span> : <PayForm id={p.id} />}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {cur && (
            <Card>
              <CardTitle icon={Snowflake} sub={`Kalan hak ${m.freeze_days_left} gün · en az 3 gün · bitiş tarihi uzar`}>Dondurma</CardTitle>
              {freezes.map((f) => (
                <form key={f.id} action={endFreeze} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-violet-tint/40 px-3.5 py-2.5 text-[14px]">
                  <input type="hidden" name="member_id" value={m.id} /><input type="hidden" name="freeze_id" value={f.id} />
                  <span><b>{date(f.starts_on)} – {date(f.ends_on)}</b> {f.starts_on <= today ? "· sürüyor" : "· planlandı"}</span>
                  <Button className="min-h-9">{f.starts_on <= today ? "Erken bitir" : "İptal et"}</Button>
                </form>
              ))}
              {m.freeze_days_left >= 3 && !freezes.length && (
                <form action={freeze} className="grid gap-3 sm:grid-cols-3">
                  <input type="hidden" name="membership_id" value={cur.id} /><input type="hidden" name="member_id" value={m.id} />
                  <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Başlangıç<input type="date" name="starts_on" defaultValue={today} min={today} className={inputCls} /></label>
                  <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Gün<input type="number" name="days" min={3} max={m.freeze_days_left} defaultValue={Math.min(7, m.freeze_days_left)} className={inputCls} /></label>
                  <div className="flex items-end"><Button className="w-full">Dondur</Button></div>
                </form>
              )}
              {m.freeze_days_left < 3 && !freezes.length && <p className="text-[13.5px] text-muted">Bu pakette dondurma hakkı yok ya da hak bitti.</p>}
              <p className="text-[12.5px] text-subtle">Erken bitirilen dondurmanın kullanılmayan günleri hakka geri eklenir.</p>
            </Card>
          )}

          <Card>
            <CardTitle icon={Receipt} sub={`${ev.length} olay`}>Zaman çizelgesi</CardTitle>
            <ol className="relative flex max-h-[560px] flex-col gap-0 overflow-y-auto pr-1">
              {ev.slice(0, 80).map((e, i) => (
                <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < Math.min(ev.length, 80) - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-24px)] w-px bg-line" aria-hidden="true" />}
                  <span className={`relative z-[1] flex size-8 shrink-0 items-center justify-center rounded-full ${e.tone}`}><e.icon size={15} aria-hidden="true" /></span>
                  <div className="flex min-w-0 flex-1 flex-col pt-0.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="text-[14px] font-semibold">{e.title}</span><span className="tnum shrink-0 text-[12px] text-subtle">{date(e.at, { day: "numeric", month: "short" })} {time(e.at)}</span></div>
                    {e.sub && <span className="text-[13px] text-muted">{e.sub}</span>}
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card>
            <CardTitle icon={NotebookPen}>Not ekle</CardTitle>
            <form action={addNote} className="flex flex-col gap-2">
              <input type="hidden" name="member_id" value={m.id} />
              <label className="sr-only" htmlFor="note">Not</label>
              <textarea id="note" name="body" rows={2} className={inputCls + " py-2"} placeholder="Örn. veli aradı, sınav tarihi değişti" />
              <div className="flex gap-2">
                <select name="kind" aria-label="Not türü" className={inputCls + " max-w-48"}><option value="note">Not</option><option value="warning">Uyarı (girişte gösterilir)</option></select>
                <Button>Ekle</Button>
              </div>
            </form>
          </Card>

          {refundable.length > 0 && (
            <Card>
              <CardTitle sub="Yalnızca yönetici · yasal cayma hakları saklıdır">İade</CardTitle>
              {refundable.map((s, i) => <RefundForm key={s.id} memberId={m.id} ms={{ id: s.id, name: pname(s), total: Number(s.total) }} quote={quotes[i] ?? { amount: 0, paid: Number(s.total), rule: "" }} />)}
            </Card>
          )}

          {admin && (
            <Card>
              <CardTitle sub="Yalnızca yönetici · KVKK silme talebi ya da hatalı kayıt">Üyeyi sil</CardTitle>
              <p className="text-[13.5px] leading-relaxed text-muted">{(sales ?? []).length ? "Bu üyenin satış geçmişi var. Muhasebe kayıtları korunur; ad, telefon, veli, notlar ve mesajlar silinip kayıt anonimleştirilir." : "Satış geçmişi yok; üye ve tüm kişisel kayıtları kalıcı olarak silinir."}</p>
              <form action={forgetMember}><input type="hidden" name="id" value={m.id} /><ConfirmButton message={`${m.full_name} için kişisel veriler kalıcı olarak silinecek. Bu işlem geri alınamaz. Devam edilsin mi?`}>{(sales ?? []).length ? "Anonimleştir" : "Üyeyi sil"}</ConfirmButton></form>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
