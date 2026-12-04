"use client";
import { useActionState, useState } from "react";
import { Button, Card, CardTitle, Field, inputCls } from "@/components/ui";
import { saveFaq, savePackageWeb, savePost, saveSite, uploadGallery } from "./actions";

type S = { error?: string; ok?: string } | null;
export const Msg = ({ s }: { s: S }) =>
  s?.error ? <p role="alert" className="rounded-xl bg-bad-tint px-3.5 py-2.5 text-[13px] font-medium text-bad">{s.error}</p>
  : s?.ok ? <p role="status" className="rounded-xl bg-ok-tint px-3.5 py-2.5 text-[13px] font-medium text-ok">{s.ok}</p> : null;
const area = inputCls + " min-h-24 py-2.5 leading-relaxed";
const Check = ({ name, label, def, hint }: { name: string; label: string; def?: boolean; hint?: string }) => (
  <label className="flex items-start gap-2.5 text-[14px]"><input type="checkbox" name={name} defaultChecked={def} className="mt-0.5 size-4 accent-brand" /><span>{label}{hint && <span className="block text-[12px] text-subtle">{hint}</span>}</span></label>
);
const grid = "grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]";

export type SiteVal = {
  hero_title?: string; hero_sub?: string; opening_date?: string | null; phone?: string; whatsapp?: string; address?: string; map_url?: string; instagram?: string;
  hours_weekday?: string; hours_weekend?: string; hours_note?: string; banner?: { active?: boolean; label?: string; text?: string; link_text?: string; link?: string; until?: string | null };
  form_open?: boolean; form_note?: string; show_menu?: boolean; show_leaderboard?: boolean; deneme_url?: string; deneme?: { single_price?: number | null; tyt?: string; lgs?: string; note?: string };
  seo?: { title?: string; description?: string; image?: string };
};
const local = (iso: string | null | undefined, len: number) => iso ? new Date(new Date(iso).getTime() + 3 * 3600e3).toISOString().slice(0, len) : "";

export function SiteForm({ v }: { v: SiteVal }) {
  const [s, action, pending] = useActionState(saveSite, null);
  const b = v.banner ?? {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <Card>
        <CardTitle sub="Ana sayfanın en üstü">Giriş bölümü</CardTitle>
        <div className={grid}>
          <Field label="Başlık" hint="İlk kelime üst satırda, kalanı sarı bantla alt satırda görünür."><input name="hero_title" defaultValue={v.hero_title} maxLength={40} className={inputCls} /></Field>
          <Field label="Açılış tarihi ve saati" hint="Doluysa sitede geri sayım çıkar."><input name="opening_date" type="datetime-local" defaultValue={local(v.opening_date, 16)} className={inputCls} /></Field>
        </div>
        <Field label="Alt metin"><textarea name="hero_sub" defaultValue={v.hero_sub} maxLength={220} className={area} /></Field>
      </Card>
      <Card>
        <CardTitle sub="Sitenin en üstünde ince şerit">Duyuru bandı</CardTitle>
        <Check name="banner_active" label="Bandı göster" def={b.active} />
        <div className={grid}>
          <Field label="Etiket"><input name="banner_label" defaultValue={b.label} maxLength={20} placeholder="AÇILIŞA ÖZEL" className={inputCls} /></Field>
          <Field label="Son gün" hint="Bu tarihten sonra kendiliğinden kalkar."><input name="banner_until" type="date" defaultValue={local(b.until, 10)} className={inputCls} /></Field>
        </div>
        <Field label="Metin"><input name="banner_text" defaultValue={b.text} maxLength={140} className={inputCls} /></Field>
        <div className={grid}>
          <Field label="Bağlantı yazısı"><input name="banner_link_text" defaultValue={b.link_text} maxLength={30} className={inputCls} /></Field>
          <Field label="Bağlantı" hint="Örn. /#onkayit ya da /etkinlikler"><input name="banner_link" defaultValue={b.link} className={inputCls} /></Field>
        </div>
      </Card>
      <Card>
        <CardTitle>İletişim ve saatler</CardTitle>
        <div className={grid}>
          <Field label="Telefon"><input name="phone" defaultValue={v.phone} className={inputCls} /></Field>
          <Field label="WhatsApp numarası" hint="5xx… ya da 905xx…"><input name="whatsapp" defaultValue={v.whatsapp} className={inputCls} /></Field>
          <Field label="Instagram kullanıcı adı"><input name="instagram" defaultValue={v.instagram} placeholder="pusulakutuphane" className={inputCls} /></Field>
        </div>
        <Field label="Adres"><input name="address" defaultValue={v.address} placeholder="Mahalle, cadde, no, Ardahan" className={inputCls} /></Field>
        <Field label="Google Haritalar bağlantısı" hint="Haritada konumu açıp Paylaş › Bağlantıyı kopyala"><input name="map_url" defaultValue={v.map_url} placeholder="https://maps.app.goo.gl/…" className={inputCls} /></Field>
        <div className={grid}>
          <Field label="Hafta içi"><input name="hours_weekday" defaultValue={v.hours_weekday} className={inputCls} /></Field>
          <Field label="Hafta sonu"><input name="hours_weekend" defaultValue={v.hours_weekend} className={inputCls} /></Field>
        </div>
        <Field label="Saat notu"><input name="hours_note" defaultValue={v.hours_note} className={inputCls} /></Field>
      </Card>
      <Card>
        <CardTitle>Ön kayıt ve bölümler</CardTitle>
        <Check name="form_open" label="Ön kayıt formu açık" def={v.form_open} hint="Kapalıyken formun yerine WhatsApp düğmesi çıkar." />
        <Field label="Form açıklaması"><input name="form_note" defaultValue={v.form_note} className={inputCls} /></Field>
        <Check name="show_menu" label="Menü sayfasını göster" def={v.show_menu} />
        <Check name="show_leaderboard" label="Haftanın en çok çalışanlarını göster" def={v.show_leaderboard} hint="Yalnızca sıralamaya izin veren üyeler, ad ve soyadın baş harfiyle." />
      </Card>
      <Card>
        <CardTitle sub="Deneme Kulübü sayfası">Deneme kulübü</CardTitle>
        <div className={grid}>
          <Field label="Tek deneme fiyatı (₺)"><input name="deneme_single" type="number" defaultValue={v.deneme?.single_price ?? ""} className={inputCls} /></Field>
          <Field label="TYT saati (pazar)"><input name="deneme_tyt" defaultValue={v.deneme?.tyt} className={inputCls} /></Field>
          <Field label="LGS saati (cumartesi)"><input name="deneme_lgs" defaultValue={v.deneme?.lgs} className={inputCls} /></Field>
        </div>
        <Field label="Tek deneme notu"><input name="deneme_note" defaultValue={v.deneme?.note} className={inputCls} /></Field>
        <Field label="Kayıt bağlantısı" hint="Kuzey'in deneme sistemindeki kayıt sayfası. Boşsa ön kayıt formuna gider."><input name="deneme_url" defaultValue={v.deneme_url} placeholder="https://…" className={inputCls} /></Field>
      </Card>
      <Card>
        <CardTitle sub="Google ve paylaşım önizlemesi">Arama motoru (SEO)</CardTitle>
        <Field label="Site başlığı"><input name="seo_title" defaultValue={v.seo?.title} maxLength={70} className={inputCls} /></Field>
        <Field label="Açıklama" hint="150–160 karakter idealdir."><textarea name="seo_description" defaultValue={v.seo?.description} maxLength={200} className={area} /></Field>
        <Field label="Paylaşım görseli" hint="WhatsApp ve Instagram'da bağlantı paylaşınca çıkan görsel. 1200×630 önerilir."><input name="seo_image" type="file" accept="image/jpeg,image/png,image/webp" className={inputCls + " py-2"} /></Field>
        {v.seo?.image && <span className="text-[12.5px] text-subtle">Şu anki görsel yüklü.</span>}
      </Card>
      <div className="sticky bottom-4 z-10 flex flex-col gap-2 rounded-2xl border border-line bg-white/95 p-3 shadow-pop backdrop-blur">
        <Msg s={s} />
        <div><Button variant="primary" disabled={pending}>{pending ? "Kaydediliyor…" : "Kaydet ve siteyi güncelle"}</Button></div>
      </div>
    </form>
  );
}

export type PostRow = { id: string; title: string; slug: string; excerpt: string | null; body: string; cover_url: string | null; published: boolean; published_at: string | null; kind: string; category: string | null; pinned: boolean; event_id: string | null };
export function PostForm({ p, kind: k0, events = [], categories = [] }: { p?: PostRow; kind?: string; events?: { id: string; title: string; starts_at: string }[]; categories?: string[] }) {
  const [kind, setKind] = useState(p?.kind ?? k0 ?? "blog");
  const [s, action, pending] = useActionState(savePost, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      {p && <input type="hidden" name="id" value={p.id} />}
      {p?.published_at && <input type="hidden" name="published_at" value={p.published_at} />}
      <Card>
        <div className="flex gap-2" role="radiogroup" aria-label="Tür">
          {[["blog", "Blog yazısı"], ["duyuru", "Duyuru"]].map(([v, l]) => (
            <label key={v} className={`flex min-h-10 cursor-pointer items-center rounded-xl border px-4 text-[14px] font-semibold ${kind === v ? "border-brand bg-brand-tint text-brand" : "border-line bg-white"}`}>
              <input type="radio" name="kind" value={v} checked={kind === v} onChange={() => setKind(v)} className="sr-only" />{l}
            </label>
          ))}
        </div>
        <Field label="Başlık"><input name="title" required defaultValue={p?.title} maxLength={120} className={inputCls + " text-[16px] font-semibold"} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Kategori" hint={kind === "blog" ? "Örn. Çalışma teknikleri, Sınav rehberi" : "Örn. Açılış, Kampanya, Etkinlik"}>
            <input name="category" list="post-cats" defaultValue={p?.category ?? ""} className={inputCls} /><datalist id="post-cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field label={`Adres (sitede /${kind === "blog" ? "blog" : "duyurular"}/…)`} hint="Boş bırakırsanız başlıktan oluşturulur."><input name="slug" defaultValue={p?.slug} className={inputCls} /></Field>
        </div>
        <Field label="Kısa özet" hint="Listede ve paylaşım önizlemesinde görünür."><textarea name="excerpt" defaultValue={p?.excerpt ?? ""} maxLength={240} className={area} /></Field>
        <Field label="Metin" hint="Paragrafların arasına boş satır bırakın. ## ile ara başlık, - ile liste yazabilirsiniz."><textarea name="body" defaultValue={p?.body} rows={14} className={area + " min-h-72 font-mono text-[13.5px]"} /></Field>
        <Field label="Kapak görseli"><input name="cover" type="file" accept="image/jpeg,image/png,image/webp" className={inputCls + " py-2"} /></Field>
        {p?.cover_url && <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="remove_cover" className="accent-brand" />Mevcut kapağı kaldır</label>}
        {kind === "duyuru" && events.length > 0 && (
          <Field label="İlgili etkinlik" hint="Seçerseniz duyurunun altında kayıt kartı çıkar.">
            <select name="event_id" defaultValue={p?.event_id ?? ""} className={inputCls}><option value="">Yok</option>{events.map((e) => <option key={e.id} value={e.id}>{new Date(e.starts_at).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })} · {e.title}</option>)}</select>
          </Field>
        )}
        <Check name="pinned" label="Başa sabitle" def={p?.pinned} hint="Listelerde en üstte görünür." />
        <Check name="published" label="Yayında" def={p?.published} hint="İşaretli değilse taslak olarak kalır, sitede görünmez." />
        <Msg s={s} />
        <div><Button variant="primary" disabled={pending}>{pending ? "Kaydediliyor…" : "Kaydet"}</Button></div>
      </Card>
    </form>
  );
}

export function FaqForm({ f, sort }: { f?: { id: string; question: string; answer: string; published: boolean }; sort?: number }) {
  const [s, action, pending] = useActionState(saveFaq, null);
  const [open, setOpen] = useState(!f);
  if (!open) return <button onClick={() => setOpen(true)} className="text-[13px] font-semibold text-brand">Düzenle</button>;
  return (
    <form action={action} className="flex w-full flex-col gap-2.5">
      {f && <input type="hidden" name="id" value={f.id} />}
      {sort != null && <input type="hidden" name="sort" value={sort} />}
      <input name="question" required defaultValue={f?.question} placeholder="Soru" aria-label="Soru" className={inputCls + " font-semibold"} />
      <textarea name="answer" required defaultValue={f?.answer} placeholder="Cevap" aria-label="Cevap" className={area} />
      <Check name="published" label="Sitede göster" def={f ? f.published : true} />
      <Msg s={s} />
      <div className="flex gap-2"><Button variant="primary" disabled={pending}>{f ? "Kaydet" : "Soru ekle"}</Button>{f && <Button type="button" onClick={() => setOpen(false)}>Kapat</Button>}</div>
    </form>
  );
}

export function GalleryUpload() {
  const [s, action, pending] = useActionState(uploadGallery, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <Field label="Görseller" hint="Birden çok seçebilirsiniz. JPG/PNG/WebP, en fazla 6 MB."><input name="files" type="file" multiple required accept="image/jpeg,image/png,image/webp" className={inputCls + " py-2"} /></Field>
      <Field label="Açıklama (isteğe bağlı)" hint="Görme engelli ziyaretçiler ve Google için. Boşsa dosya adı kullanılır."><input name="alt" className={inputCls} placeholder="Örn. Odak Salonu, akşam" /></Field>
      <Msg s={s} />
      <div><Button variant="primary" disabled={pending}>{pending ? "Yükleniyor…" : "Yükle"}</Button></div>
    </form>
  );
}

export function PackageWebForm({ p }: { p: { code: string; name: string; web_visible: boolean; web_highlight: boolean; web_badge: string | null; web_blurb: string | null; web_features: string[] } }) {
  const [s, action, pending] = useActionState(savePackageWeb, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="code" value={p.code} />
      <div className="flex flex-wrap gap-x-6 gap-y-2"><Check name="web_visible" label="Sitede göster" def={p.web_visible} /><Check name="web_highlight" label="Öne çıkar (mavi kart)" def={p.web_highlight} /></div>
      <div className={grid}>
        <Field label="Rozet"><input name="web_badge" defaultValue={p.web_badge ?? ""} maxLength={24} placeholder="EN ÇOK SEÇİLEN" className={inputCls} /></Field>
        <Field label="Fiyat altı yazı"><input name="web_blurb" defaultValue={p.web_blurb ?? ""} maxLength={60} placeholder="Günü yaklaşık 167 ₺" className={inputCls} /></Field>
      </div>
      <Field label="Özellikler" hint="Her satıra bir madde, en fazla 8."><textarea name="features" defaultValue={p.web_features.join("\n")} className={area} /></Field>
      <Msg s={s} />
      <div><Button disabled={pending}>Kaydet</Button></div>
    </form>
  );
}
