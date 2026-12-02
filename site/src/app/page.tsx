import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BarChart3, BellRing, CalendarClock, ClipboardCheck, Clock, Coffee, CreditCard, GlassWater, Lock, MapPin, MessageCircle, Phone, QrCode, ShieldCheck, Smartphone, Sofa, Trophy, UtensilsCrossed, VolumeX } from "lucide-react";
import { getSite } from "@/lib/data";
import { fmt, hm, telLink, tl, waLink } from "@/lib/format";
import { Hero } from "@/components/hero";
import { Marquee } from "@/components/marquee";
import { Spaces } from "@/components/spaces";
import { Pricing } from "@/components/pricing";
import { Faq } from "@/components/faq";
import { Gallery } from "@/components/gallery";
import { LeadForm } from "@/components/lead-form";
import { EventCard } from "@/components/event-card";
import { Item, Reveal, Stagger } from "@/components/reveal";
import { Btn, SectionHead, Wrap } from "@/components/ui";

export const revalidate = 300;

const FALLBACK_GALLERY = [
  { url: "/img/giris.webp", alt: "Girişten kahve barına bakış" },
  { url: "/img/odak.webp", alt: "Odak Salonu" },
  { url: "/img/meydan.webp", alt: "Meydan: yuvarlak masalar ve duvar tezgâhı" },
  { url: "/img/bar.webp", alt: "Kahve barı" },
  { url: "/img/odak-2.webp", alt: "Odak Salonu, arka taraftan" },
];

export default async function Home() {
  const d = await getSite();
  const s = d.site;
  const cap = d.capacity ?? { odak: 25, meydan: 14 };
  const extras = d.packages.filter((p) => p.kind === "locker");
  const photocopy = d.menu.find((m) => m.category === "fotokopi");
  const club = d.packages.filter((p) => ["club", "combo"].includes(p.kind));
  const gallery = d.gallery.length ? d.gallery : FALLBACK_GALLERY;
  const interests = [...d.packages.filter((p) => ["single_entry", "membership"].includes(p.kind)).map((p) => p.name), ...(club.length ? ["Deneme kulübü"] : []), "Henüz karar vermedim"];

  return (
    <>
      <Hero title={s.hero_title} sub={s.hero_sub} whatsapp={s.whatsapp} opening={s.opening_date} odak={cap.odak} />
      <Marquee />

      {/* NEDEN */}
      <section id="neden" className="py-24 sm:py-28">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="NEDEN PUSULA" title={<>Odaklan. <span className="band">İlerle.</span></>} lead="Evde dikkat dağılır, kafede gürültü çok. Pusula ikisinin arasında: ciddi bir çalışma yeri, ama soğuk değil." /></Reveal>
          <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              [VolumeX, "Gerçek sessizlik", "Odak Salonu'nda konuşma yok, telefon sessizde. Görüşme dışarıda yapılır."],
              [BarChart3, "Düzen ve takip", "Girişte ve çıkışta QR okutursun; bugün kaç saat çalıştığını görürsün."],
              [ClipboardCheck, "Deneme kulübü", "Gerçek sınav saatinde, gözetmenli salonda deneme ve analiz karnesi."],
              [Coffee, "Kahve barı", "Her girişte bir çay ya da filtre kahve bizden. Fotokopi aynı tezgâhta."],
            ].map(([I, t, x]) => {
              const Icon = I as typeof VolumeX;
              return (
                <Item key={t as string} className="h-full">
                  <article className="group flex h-full flex-col gap-4 rounded-3xl bg-paper p-7 transition-colors duration-300 hover:bg-night hover:text-white">
                    <span className="flex size-[52px] items-center justify-center rounded-2xl bg-white text-brand transition-all duration-300 group-hover:rotate-[-8deg] group-hover:bg-accent group-hover:text-night"><Icon size={26} aria-hidden="true" /></span>
                    <h3 className="text-[19px] font-bold">{t as string}</h3>
                    <p className="text-[15.5px] leading-relaxed text-muted transition-colors group-hover:text-white/70">{x as string}</p>
                  </article>
                </Item>
              );
            })}
          </Stagger>
        </Wrap>
      </section>

      {/* ALANLAR */}
      <section id="alanlar" className="bg-paper py-24 sm:py-28">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="ALANLAR" title="Her ruh hâline bir masa." lead="Sessiz salonda odaklan, Meydan'da arkadaşınla soru çöz, molada kahveni al." /></Reveal>
          <Reveal><Spaces odak={cap.odak} meydan={cap.meydan} /></Reveal>
        </Wrap>
      </section>

      {/* NASIL */}
      <section className="py-24 sm:py-28">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="NASIL ÇALIŞIR" title="Üç adımda masandasın." /></Reveal>
          <Stagger className="relative grid gap-5 md:grid-cols-3" gap={0.15}>
            <div aria-hidden="true" className="absolute left-0 right-0 top-[54px] hidden h-[2px] bg-[repeating-linear-gradient(90deg,var(--color-line)_0_10px,transparent_10px_18px)] md:block" />
            {[
              [QrCode, "Paketini al", "Kasada ya da ön kayıtla. Üyeliğin QR kodla tanımlanır: kart ya da telefon."],
              [Sofa, "QR'ını okut, masana geç", "Girişte okut, ikramını al. Odak ya da Meydan, yerini sen seç."],
              [BarChart3, "Çıkışta tekrar okut", "Bugün kaç saat çalıştığın kaydedilir. Haftanı gör, hedefini büyüt."],
            ].map(([I, t, x], i) => {
              const Icon = I as typeof QrCode;
              return (
                <Item key={t as string}>
                  <div className="relative flex h-full flex-col gap-4 rounded-3xl border-[1.5px] border-line bg-white p-8">
                    <div className="flex items-center justify-between">
                      <span className="display flex size-14 items-center justify-center rounded-full bg-brand text-[24px] text-white">{i + 1}</span>
                      <Icon size={30} className="text-ink" aria-hidden="true" />
                    </div>
                    <h3 className="text-[20px] font-bold">{t as string}</h3>
                    <p className="text-[15.5px] leading-relaxed text-muted">{x as string}</p>
                  </div>
                </Item>
              );
            })}
          </Stagger>
        </Wrap>
      </section>

      {/* FİYATLAR */}
      <section id="fiyatlar" className="relative overflow-hidden bg-paper py-24 sm:py-28">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="FİYATLAR" title={<>Ne kadar gelirsen, <span className="band">o kadar ucuz.</span></>} lead="Tüm fiyatlara KDV dahil. Nakit, kart ve havale geçerli." /></Reveal>
          <Pricing packages={d.packages} />
          {(extras.length > 0 || photocopy) && (
            <Reveal className="flex flex-wrap gap-3">
              {extras.map((p) => <div key={p.code} className="flex min-w-[220px] flex-1 items-center gap-3.5 rounded-2xl bg-white p-5"><Lock size={22} className="text-brand" aria-hidden="true" /><span className="flex flex-col"><span className="text-[14px] text-muted">Kişisel dolap</span><strong className="text-[16px]">{tl(p.price)} / ay</strong></span></div>)}
              {photocopy && <div className="flex min-w-[220px] flex-1 items-center gap-3.5 rounded-2xl bg-white p-5"><CreditCard size={22} className="text-brand" aria-hidden="true" /><span className="flex flex-col"><span className="text-[14px] text-muted">{photocopy.name}</span><strong className="text-[16px]">{tl(photocopy.price)}{photocopy.member_price != null ? ` · üyeye ${tl(photocopy.member_price)}` : ""}</strong></span></div>}
              {s.show_menu && <Link href="/menu" className="group flex min-w-[220px] flex-1 items-center justify-between gap-3.5 rounded-2xl bg-night p-5 text-white"><span className="flex flex-col"><span className="text-[14px] text-white/70">Kahve barı ve kırtasiye</span><strong className="text-[16px]">Menünün tamamı</strong></span><ArrowRight className="text-accent transition-transform group-hover:translate-x-1" aria-hidden="true" /></Link>}
            </Reveal>
          )}
        </Wrap>
      </section>

      {/* DENEME KULÜBÜ */}
      <section id="deneme" className="grain overflow-hidden bg-night py-24 text-white sm:py-28">
        <Wrap className="grid gap-14 lg:grid-cols-2">
          <Reveal className="flex flex-col gap-7">
            <SectionHead light eyebrow="DENEME KULÜBÜ" title="Deneme günü." lead="Gerçek sınav düzeninde, gözetmenli salonda deneme. YKS ve LGS adayları için; sezonluk kulübe yazıl ya da her denemeye tek tek gir." />
            <div className="flex flex-col gap-5">
              {[[Clock, "Gerçek sınav saati", "TYT pazar 10.15'te, LGS cumartesi 10.00'da."], [ShieldCheck, "Gözetmenli salon", "Telefonlar kutuda, ilk 75 dakika çıkış yok."], [BarChart3, "48 saatte karne", "Net, konu bazlı yanlışlar, Ardahan içi sıralama."]].map(([I, t, x]) => {
                const Icon = I as typeof Clock;
                return <div key={t as string} className="flex items-start gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-accent"><Icon size={22} aria-hidden="true" /></span><span className="flex flex-col gap-0.5"><strong className="text-[16.5px]">{t as string}</strong><span className="text-[15px] text-white/70">{x as string}</span></span></div>;
              })}
            </div>
            <div><Btn href="/deneme-kulubu" kind="yellow" big arrow>Deneme Kulübü&apos;nü incele</Btn></div>
          </Reveal>
          <Reveal delay={0.15} className="flex flex-col justify-center">
            <div className="border-t border-white/10">
              {s.deneme?.single_price && <Row a="Tek deneme" b={tl(s.deneme.single_price)} c="Net sonucu ve Ardahan içi sıralama" />}
              {club.map((p, i) => <Row key={p.code} a={p.name} b={tl(p.price)} c={p.blurb ?? (p.kind === "combo" ? "Yıllık giriş + sezonluk kulüp" : "Eylül–Haziran, analiz karnesi ve gelişim grafiği")} hi={i === club.length - 1} />)}
            </div>
          </Reveal>
        </Wrap>
      </section>

      {/* ETKİNLİKLER */}
      {d.events.length > 0 && (
        <section className="py-24 sm:py-28">
          <Wrap className="flex flex-col gap-12">
            <Reveal className="flex flex-wrap items-end justify-between gap-6">
              <SectionHead eyebrow="ETKİNLİKLER" title="Yakında Pusula'da." lead="Söyleşiler, kitap sohbetleri ve meydan okumalar. Kontenjan sınırlı; kaydını buradan yap." />
              <Btn href="/etkinlikler" kind="ghost" arrow>Tümünü gör</Btn>
            </Reveal>
            <Stagger className="grid gap-5 lg:grid-cols-2">{d.events.slice(0, 4).map((e) => <Item key={e.id} className="h-full"><div className="h-full rounded-3xl border-[1.5px] border-line"><EventCard e={e} /></div></Item>)}</Stagger>
          </Wrap>
        </section>
      )}

      {/* VELİLER */}
      <section id="veliler" className="bg-paper py-24 sm:py-28">
        <Wrap className="grid items-start gap-12 lg:grid-cols-[1fr_1.6fr]">
          <Reveal className="flex flex-col gap-6 lg:sticky lg:top-28">
            <SectionHead eyebrow="VELİLER İÇİN" title="Güvenli, düzenli, takip edilebilir." lead="Pusula bir eğitim kurumu değil, bir çalışma yeri. Ders anlatılmaz; çocuğunuz kendi çalışmasını sessiz ve denetimli bir ortamda yapar." />
            <div><Btn href={waLink(s.whatsapp, "Merhaba, veli olarak bilgi almak istiyorum.")} external kind="dark" icon={<MessageCircle size={18} aria-hidden="true" />}>Veli olarak bilgi al</Btn></div>
          </Reveal>
          <Stagger className="grid gap-4 sm:grid-cols-2">
            {[[QrCode, "Giriş ve çıkış kayıtlı", "Çocuğunuzun ne zaman geldiği ve çıktığı QR ile kaydedilir."], [BellRing, "22.00 sonrası veli onayı", "18 yaş altı üyeler gece 22.00'den sonra yalnızca veli onayıyla kalır."], [BarChart3, "Deneme sonuçları size de gelir", "Analiz karnesi 48 saat içinde öğrenciye ve veliye gönderilir."], [ShieldCheck, "Az veri, açık kurallar", "Ad, telefon ve sınav türü yeterli. Kimlik bilgisi kaydedilmez."]].map(([I, t, x]) => {
              const Icon = I as typeof QrCode;
              return <Item key={t as string} className="h-full"><div className="flex h-full flex-col gap-3 rounded-3xl bg-white p-7"><Icon size={28} className="text-brand" aria-hidden="true" /><h3 className="text-[18px] font-bold">{t as string}</h3><p className="text-[15px] leading-relaxed text-muted">{x as string}</p></div></Item>;
            })}
          </Stagger>
        </Wrap>
      </section>

      {/* KURALLAR */}
      <section className="py-24 sm:py-28">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead eyebrow="KURALLAR" title="Herkes için sessiz bir gün." lead="Kurallar kayıtta imzalanan sözleşmede yazar ve salonda asılıdır." /></Reveal>
          <Stagger className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {[[VolumeX, "Odak'ta tam sessizlik", "İlk uyarıda masaya kart bırakılır, ikincide Meydan'a davet edilirsin."], [Smartphone, "Telefon sessizde", "Görüşmeler salon dışında yapılır."], [GlassWater, "Odak'ta kapaklı içecek", "Meydan ve Mola'da içecek serbest."], [CalendarClock, "Boş masa 30 dakika", "Daha uzun boş kalan masadaki eşyalar rafa alınır. Yemek molası 60 dakika."], [UtensilsCrossed, "Dışarıdan yemek yok", "Su ve kendi termosun serbest."], [CreditCard, "Üyelik kişiye özel", "Başkasına kullandırılan üyelik ikinci seferde iptal edilir."]].map(([I, t, x]) => {
              const Icon = I as typeof VolumeX;
              return <Item key={t as string}><div className="flex items-start gap-4 border-t-[1.5px] border-line py-6"><Icon size={26} className="shrink-0 text-brand" aria-hidden="true" /><span className="flex flex-col gap-1.5"><strong className="text-[17px]">{t as string}</strong><span className="text-[15px] leading-relaxed text-muted">{x as string}</span></span></div></Item>;
            })}
          </Stagger>
        </Wrap>
      </section>

      {/* SIRALAMA */}
      {s.show_leaderboard && d.leaderboard.length > 0 && (
        <section className="bg-brand py-24 text-white sm:py-28">
          <Wrap className="grid items-center gap-12 lg:grid-cols-2">
            <Reveal><SectionHead light eyebrow="BU HAFTA" title="Bugün kaç saat?" lead="Bu haftanın en çok çalışanları. Yalnızca sıralamada görünmeye izin veren üyeler; ad ve soyadın baş harfi." /></Reveal>
            <Stagger className="flex flex-col gap-2.5">
              {d.leaderboard.map((l, i) => (
                <Item key={l.name + i}><div className="flex items-center gap-4 rounded-2xl bg-white/10 px-5 py-4 backdrop-blur">
                  <span className={`display flex size-11 items-center justify-center rounded-xl text-[18px] ${i === 0 ? "bg-accent text-night" : "bg-white/15"}`}>{i === 0 ? <Trophy size={20} aria-hidden="true" /> : i + 1}</span>
                  <span className="flex-1 text-[17px] font-semibold">{l.name}{l.exam && <span className="ml-2 text-[13px] font-medium text-white/60">{l.exam}</span>}</span>
                  <span className="display text-[17px]">{hm(l.minutes)}</span>
                </div></Item>
              ))}
            </Stagger>
          </Wrap>
        </section>
      )}

      {/* GALERİ */}
      <section id="galeri" className="bg-paper py-24 sm:py-28">
        <Wrap className="flex flex-col gap-10">
          <Reveal><SectionHead eyebrow="MEKÂN" title="Pusula'ya bir bakış." /></Reveal>
          <Gallery items={gallery} />
          {!d.gallery.length && <p className="text-[14px] text-muted">Görseller 3D tasarım çalışmasıdır; açılışta gerçek fotoğraflarla değişecek.</p>}
        </Wrap>
      </section>

      {/* DUYURULAR */}
      {d.posts.length > 0 && (
        <section className="py-24 sm:py-28">
          <Wrap className="flex flex-col gap-12">
            <Reveal className="flex flex-wrap items-end justify-between gap-6"><SectionHead eyebrow="DUYURULAR" title="Pusula'dan haberler." /><Btn href="/duyurular" kind="ghost" arrow>Tümü</Btn></Reveal>
            <Stagger className="grid gap-5 md:grid-cols-3">
              {d.posts.slice(0, 3).map((p) => (
                <Item key={p.slug} className="h-full">
                  <Link href={`/duyurular/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-3xl border-[1.5px] border-line transition-colors hover:border-ink">
                    <div className="relative aspect-[16/10] overflow-hidden bg-paper">{p.cover_url ? <Image src={p.cover_url} alt="" fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover transition-transform duration-700 group-hover:scale-105" /> : <div className="grain flex size-full items-center justify-center bg-brand"><span className="display text-[42px] text-white/90">P</span></div>}</div>
                    <div className="flex flex-1 flex-col gap-2.5 p-6">{p.published_at && <span className="text-[13px] font-semibold text-brand">{fmt(p.published_at, { day: "numeric", month: "long", year: "numeric" })}</span>}<h3 className="text-[19px] font-bold leading-snug">{p.title}</h3>{p.excerpt && <p className="line-clamp-2 text-[15px] text-muted">{p.excerpt}</p>}</div>
                  </Link>
                </Item>
              ))}
            </Stagger>
          </Wrap>
        </section>
      )}

      {/* SSS */}
      {d.faqs.length > 0 && (
        <section id="sss" className="py-24 sm:py-28">
          <Wrap className="grid gap-12 lg:grid-cols-[1fr_2fr]">
            <Reveal className="flex flex-col gap-6"><SectionHead eyebrow="SSS" title="Aklına takılanlar." lead="Cevabı burada yoksa WhatsApp'tan yaz, hemen dönelim." /><div><Btn href={waLink(s.whatsapp)} external kind="ghost" icon={<MessageCircle size={18} aria-hidden="true" />}>WhatsApp&apos;tan sor</Btn></div></Reveal>
            <Reveal delay={0.1}><Faq items={d.faqs} /></Reveal>
          </Wrap>
        </section>
      )}

      {/* ÖN KAYIT + İLETİŞİM */}
      <section id="onkayit" className="relative overflow-hidden bg-brand py-24 text-white sm:py-28">
        <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-1/3 size-[420px] rounded-full bg-white/10 blur-3xl" />
        <Wrap className="relative grid items-start gap-12 lg:grid-cols-[1fr_1.35fr]">
          <Reveal className="flex flex-col gap-8" >
            <div id="iletisim" className="flex flex-col gap-4">
              <div className="flex items-center gap-2.5 text-[13px] font-bold tracking-[.16em] text-accent"><span aria-hidden="true" className="h-[2px] w-6 rounded-full bg-accent" />ÖN KAYIT</div>
              <h2 className="display text-[38px] leading-[1.08] sm:text-[48px]">Yerini şimdiden <span className="band text-night">ayır.</span></h2>
              {s.banner?.active && s.banner.text && <p className="max-w-[460px] text-[17px] leading-relaxed text-white/80">{s.banner.text}</p>}
            </div>
            <ul className="flex flex-col gap-5">
              {s.phone && <Info icon={<Phone size={21} aria-hidden="true" />} t="Telefon" v={<a href={telLink(s.phone)} className="hover:underline">{s.phone}</a>} />}
              <Info icon={<MapPin size={21} aria-hidden="true" />} t="Adres" v={s.address ? (s.map_url ? <a href={s.map_url} target="_blank" rel="noreferrer" className="hover:underline">{s.address}</a> : s.address) : "Ardahan merkez · adres çok yakında"} />
              <Info icon={<Clock size={21} aria-hidden="true" />} t="Çalışma saatleri" v={<>Hafta içi {s.hours_weekday}<br />Hafta sonu {s.hours_weekend}</>} sub={s.hours_note} />
            </ul>
            {s.map_url && <a href={s.map_url} target="_blank" rel="noreferrer" className="group flex items-center justify-between rounded-2xl bg-white/10 p-5 font-semibold backdrop-blur transition-colors hover:bg-white/15">Haritada aç <ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></a>}
          </Reveal>
          <Reveal delay={0.1}>
            {s.form_open ? <LeadForm exams={s.exams} packages={interests} note={s.form_note} /> : (
              <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 rounded-[28px] bg-white p-9 text-center text-ink"><h3 className="display text-[26px]">Ön kayıt şu an kapalı.</h3><p className="text-muted">Bilgi almak için WhatsApp&apos;tan yazabilirsin.</p><Btn href={waLink(s.whatsapp)} external>WhatsApp&apos;tan yaz</Btn></div>
            )}
          </Reveal>
        </Wrap>
      </section>
    </>
  );
}

function Row({ a, b, c, hi }: { a: string; b: string; c: string; hi?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-b border-white/10 py-6">
      <span className="flex max-w-[420px] flex-col gap-1"><strong className="text-[18px]">{a}</strong><span className="text-[14.5px] leading-relaxed text-white/65">{c}</span></span>
      <span className={`display text-[28px] ${hi ? "text-accent" : ""}`}>{b}</span>
    </div>
  );
}
function Info({ icon, t, v, sub }: { icon: React.ReactNode; t: string; v: React.ReactNode; sub?: string }) {
  return (
    <li className="flex items-start gap-4">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/15">{icon}</span>
      <span className="flex flex-col gap-0.5"><span className="text-[13.5px] text-white/70">{t}</span><strong className="text-[17px] leading-snug">{v}</strong>{sub && <span className="text-[13.5px] text-white/65">{sub}</span>}</span>
    </li>
  );
}
