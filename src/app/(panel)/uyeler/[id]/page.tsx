import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { Avatar, Badge, Button, Card, CardTitle, LinkButton, inputCls } from "@/components/ui";
import { date, initials, time, tl, payLabel, todayISO } from "@/lib/format";
import { addNote, freeze, reissueQr } from "../actions";

export const dynamic = "force-dynamic";

export default async function UyeDetay({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ hata?: string }> }) {
  const { id } = await params;
  const { hata } = await searchParams;
  const supabase = await createClient();
  const { data: m } = await supabase.from("member_overview").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();
  const [{ data: visits }, { data: sales }, { data: notes }, { data: open }] = await Promise.all([
    supabase.from("visits").select("id, checked_in_at, checked_out_at, hall").eq("member_id", id).order("checked_in_at", { ascending: false }).limit(10),
    supabase.from("memberships").select("id, total, payment, installments, pos_receipt_no, starts_on, ends_on, status, created_at, packages(name)").eq("member_id", id).order("created_at", { ascending: false }),
    supabase.from("member_notes").select("id, kind, body, created_at, staff(full_name)").eq("member_id", id).order("created_at", { ascending: false }),
    supabase.from("visits").select("id").eq("member_id", id).is("checked_out_at", null).maybeSingle(),
  ]);
  const cur = sales?.find((s) => s.id === m.membership_id);
  const qr = await QRCode.toDataURL("P:" + m.qr_secret, { margin: 1, width: 200 });
  const week = (visits ?? []).filter((v) => new Date(v.checked_in_at) > new Date(Date.now() - 7 * 864e5))
    .reduce((a, v) => a + ((v.checked_out_at ? new Date(v.checked_out_at) : new Date()).getTime() - new Date(v.checked_in_at).getTime()) / 6e4, 0);

  return (
    <>
      <Link href="/uyeler" className="text-sm font-semibold text-brand">← Üyeler</Link>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Avatar text={initials(m.full_name)} size={64} />
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5"><h1 className="font-display text-[26px] font-bold">{m.full_name}</h1><Badge>{m.display_status}</Badge>{open && <Badge>İçeride</Badge>}</div>
            <span className="text-sm text-muted">Üye no {m.member_no} · {m.exam ?? "Sınav yok"} · Kayıt {date(m.created_at)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <a className="inline-flex min-h-11 items-center rounded-[10px] border-[1.5px] border-line bg-white px-4 font-semibold" target="_blank" rel="noreferrer" href={`https://wa.me/90${m.phone.slice(-10)}`}>WhatsApp</a>
          <LinkButton href={`/paket-sat?uye=${m.id}`} variant="primary">Paket sat</LinkButton>
        </div>
      </header>
      {hata && <p role="alert" className="rounded-lg bg-[#FDE7E4] px-3 py-2 text-sm text-[#9B2C1F]">{hata}</p>}

      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(360px,1fr))]">
        <div className="flex flex-col gap-4">
          {cur ? (
            <section className="flex flex-col gap-3.5 rounded-2xl bg-brand p-5 text-white">
              <div className="flex items-center justify-between"><span className="text-[13px] font-semibold tracking-widest">AKTİF ÜYELİK</span><span className="rounded-full bg-accent px-2.5 py-1 text-[12.5px] font-bold text-night">{m.package_name}</span></div>
              <div className="flex items-end justify-between gap-3">
                <div><div className="font-display text-[34px] font-bold leading-none">{m.days_left} gün</div><div className="mt-1.5 text-sm">kaldı · bitiş {date(m.ends_on, { day: "numeric", month: "long", year: "numeric" })}</div></div>
                <div className="text-right text-sm">{tl(cur.total)}<br />{payLabel[cur.payment]}{cur.installments > 1 ? ` · ${cur.installments} taksit` : ""}</div>
              </div>
              <div className="flex justify-between text-sm"><span>Dondurma hakkı</span><b>{m.freeze_days_left} gün</b></div>
            </section>
          ) : (
            <Card><CardTitle>Aktif üyelik yok</CardTitle><p className="text-sm text-muted">Paket satarak üyeliği başlatın.</p></Card>
          )}
          <Card>
            <CardTitle>Bilgiler</CardTitle>
            {[["Telefon", m.phone], ["Veli telefonu", m.guardian_phone ?? "—"], ["Doğum yılı", m.birth_year ?? "—"], ["KVKK onayı", m.kvkk_accepted_at ? date(m.kvkk_accepted_at) : "Yok"], ["Sıralamada görünme", m.ranking_consent ? "İzin var" : "İzin yok"], ["Kart yenileme", m.card_reissues]].map(([k, v]) => (
              <div key={String(k)} className="flex justify-between border-b border-soft py-2 text-[14.5px] last:border-0"><span className="text-muted">{k}</span><span className="font-semibold">{v}</span></div>
            ))}
          </Card>
          <Card>
            <CardTitle>Üye QR kodu</CardTitle>
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`${m.full_name} QR kodu`} width={140} height={140} />
              <form action={reissueQr} className="flex flex-col gap-2 text-sm text-muted">
                Kart kaybolursa yeni kod üretin; eski kart çalışmaz.
                <input type="hidden" name="member_id" value={m.id} />
                <Button>QR yenile (50 ₺)</Button>
              </form>
            </div>
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <CardTitle right={<span className="text-sm text-muted">Son 7 gün: {Math.floor(week / 60)} sa {Math.round(week % 60)} dk</span>}>Giriş geçmişi</CardTitle>
            <table className="w-full text-left text-[14.5px]"><thead><tr className="text-[12.5px] text-muted">{["TARİH", "GİRİŞ", "ÇIKIŞ", "SALON"].map((h) => <th key={h} className="border-b-[1.5px] border-line py-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody>{visits?.map((v) => <tr key={v.id}><td className="border-b border-soft py-2">{date(v.checked_in_at, { day: "numeric", month: "short" })}</td><td className="border-b border-soft py-2">{time(v.checked_in_at)}</td><td className="border-b border-soft py-2">{v.checked_out_at ? time(v.checked_out_at) : "—"}</td><td className="border-b border-soft py-2">{v.hall === "odak" ? "Odak Salonu" : "Meydan"}</td></tr>)}
                {!visits?.length && <tr><td colSpan={4} className="py-4 text-muted">Henüz giriş yok.</td></tr>}</tbody></table>
          </Card>
          {cur && m.freeze_days_left >= 3 && (
            <Card>
              <CardTitle>Dondur</CardTitle>
              <form action={freeze} className="grid gap-3 sm:grid-cols-3">
                <input type="hidden" name="membership_id" value={cur.id} /><input type="hidden" name="member_id" value={m.id} />
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Başlangıç<input type="date" name="starts_on" defaultValue={todayISO()} className={inputCls} /></label>
                <label className="flex flex-col gap-1.5 text-sm font-semibold">Gün<input type="number" name="days" min={3} max={m.freeze_days_left} defaultValue={7} className={inputCls} /></label>
                <div className="flex items-end"><Button className="w-full">Dondur</Button></div>
              </form>
              <p className="text-[13px] text-muted">En az 3 gün. Bitiş tarihi dondurulan gün kadar uzar.</p>
            </Card>
          )}
          <Card>
            <CardTitle>Satışlar</CardTitle>
            {sales?.map((s) => (
              <div key={s.id} className="flex justify-between border-b border-soft py-2 text-[14.5px] last:border-0">
                <span>{(s.packages as unknown as { name: string })?.name} · {date(s.starts_on)} – {date(s.ends_on)}</span>
                <span className="font-semibold">{tl(s.total)}{s.pos_receipt_no ? ` · fiş ${s.pos_receipt_no}` : ""}</span>
              </div>
            ))}
            {!sales?.length && <p className="text-sm text-muted">Satış yok.</p>}
          </Card>
          <Card>
            <CardTitle>Notlar ve uyarılar</CardTitle>
            {notes?.map((n) => (
              <div key={n.id} className="rounded-lg bg-paper px-3.5 py-3 text-[14.5px]">
                <b>{date(n.created_at)} · {n.kind === "warning" ? "Uyarı" : "Not"}</b><br />{n.body}
                <span className="block text-[13px] text-muted">{(n.staff as unknown as { full_name: string } | null)?.full_name}</span>
              </div>
            ))}
            <form action={addNote} className="flex flex-col gap-2">
              <input type="hidden" name="member_id" value={m.id} />
              <label className="sr-only" htmlFor="note">Not</label>
              <textarea id="note" name="body" rows={2} className={inputCls + " py-2"} placeholder="Not ekle" />
              <div className="flex gap-2">
                <select name="kind" aria-label="Not türü" className={inputCls + " max-w-40"}><option value="note">Not</option><option value="warning">Uyarı</option></select>
                <Button>Ekle</Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
