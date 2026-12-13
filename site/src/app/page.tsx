import Image from "next/image";
import { BarChart3, BellRing, BookOpen, GraduationCap, Laptop, Library, CalendarClock, Clock, CreditCard, GlassWater, MapPin, MessageCircle, Phone, QrCode, ShieldCheck, Smartphone, Trophy, UtensilsCrossed, VolumeX } from "lucide-react";
import { getDigital, getExams, getSite } from "@/lib/data";
import { hm, telLink, tl, waLink } from "@/lib/format";
import { CountUp, Hero, type Fact, MiniSeats, PriceSwitch, ScrollWords, SpaceCarousel } from "@/components/home";
import { Faq } from "@/components/faq";
import { Gallery } from "@/components/gallery";
import { LeadForm } from "@/components/lead-form";
import { EventCard } from "@/components/event-card";
import { PostCard } from "@/components/post-card";
import { Item, Reveal, Stagger } from "@/components/reveal";
import { Btn, More, SectionHead, Wrap } from "@/components/ui";
import { Hl } from "@/components/compass";
import { DigitalGrid } from "@/components/digital";
import { UpcomingExams } from "@/components/exam-calendar";

export const revalidate = 300;

const AUDIENCE = [
  { I: GraduationCap, t: "Sınava hazırlananlar", x: "YKS, LGS, KPSS ya da ALES: sessiz salon, düzenli gün ve gerçek sınav provası.", c: ["YKS", "LGS", "KPSS", "ALES"], href: "/deneme-kulubu", l: "Deneme Kulübü" },
  { I: Library, t: "Üniversite öğrencileri", x: "Vize-final haftası, ödev, proje ya da tez. Tek başına Odak'ta, grupla Meydan'da.", c: ["Vize-final", "Proje", "Tez"], href: "/rezervasyon", l: "Masanı ayır" },
  { I: Laptop, t: "Uzaktan ve serbest çalışanlar", x: "Evden çıkmak isteyenlere priz, Wi-Fi, lambalı masa ve gün boyu kahve.", c: ["Wi-Fi", "Priz", "Kahve"], href: "/#fiyatlar", l: "Fiyatlar" },
  { I: BookOpen, t: "Okumayı sevenler", x: "Okuma köşesinde kitabın ve kahvenle sakin bir saat; arada bir de kitap sohbetleri.", c: ["Okuma köşesi", "Kitap sohbeti"], href: "/etkinlikler", l: "Etkinlikler" },
];

export default async function Home() {
  const [d, exams, digital] = await Promise.all([getSite(), getExams(), getDigital()]);
  const s = d.site;
  const todayTR = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
  const nextExams = exams.filter((e) => e.date >= todayTR && e.status === "planned").slice(0, 3);
  const cap = d.capacity ?? { odak: 25, meydan: 14 };
  const locker = d.packages.find((p) => p.kind === "locker");
  const photocopy = d.menu.find((m) => m.category === "fotokopi");
  const club = d.packages.filter((p) => ["club", "combo"].includes(p.kind));
  const interests = [...d.packages.filter((p) => ["single_entry", "membership"].includes(p.kind)).map((p) => p.name), ...(club.length ? ["Deneme kulübü"] : []), "Henüz karar vermedim"];
  const acilis = d.discounts?.find((x) => x.code === "acilis");
  const blog = d.posts.filter((p) => p.kind === "blog").slice(0, 3);
  const single = d.packages.filter((p) => p.kind === "single_entry").sort((x, y) => x.price - y.price)[0];
  const monthly = d.packages.find((p) => p.kind === "membership" && p.duration_days === 30 && !/sabah/i.test(p.name));
  const [o1, c1] = s.hours_weekday.split(/[–-]/).map((x) => { const [h, m] = x.trim().split(/[.:]/).map(Number); return h * 60 + (m || 0); });
  const mins = Number.isFinite(o1) && Number.isFinite(c1) ? ((c1 <= o1 ? c1 + 1440 : c1) - o1) : 0;
  const span = mins ? String(mins / 60).replace(".", ",") : "";
  const facts: Fact[] = [
    { v: span ? `${span} saat` : s.hours_weekday, l: `Her gün ${s.hours_weekday.replace(/\s/g, "")}` },
    ...(single ? [{ v: tl(single.price), l: "Günlük giriş, ikram dahil" }] : []),
    ...(monthly ? [{ v: tl(monthly.price), l: "Aylık sınırsız" }] : []),
    ...(acilis ? [{ v: `%${acilis.pct}`, l: "Ön kayda ilk ay indirim" }] : [{ v: "Wi-Fi", l: "Priz ve lamba her masada" }]),
  ].slice(0, 4);
  const bn = s.banner;
  const heroBanner = bn?.active && bn.text && (!bn.until || new Date(bn.until) > new Date()) ? { label: bn.label, text: bn.text, link: bn.link, link_text: bn.link_text } : null;
  const closing = s.hours_weekday.split(/[–-]/)[1]?.trim() || "00.00";

  return (
    <>
      <Hero title={s.hero_title} sub={s.hero_sub} opening={s.opening_date} facts={facts} banner={heroBanner} />

      {/* MANİFESTO */}
      <section className="py-28 sm:py-40">
        <Wrap><ScrollWords text="Evde dikkat dağılır. Kafede gürültü çok. Pusula ikisinin arasında: *ciddi *bir *çalışma *yeri, ama soğuk değil." /></Wrap>
      </section>

      {/* KİMLER İÇİN */}
      <section id="kimler" className="pb-28 sm:pb-36">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead deg={0} eyebrow="Kimler için" title={<>Çalışmak isteyen <Hl>herkese.</Hl></>} lead="Sınav yılında da olsan, tezini yazıyor ya da uzaktan çalışıyor da olsan, sadece kitabını okumak da istesen: masan, kahven ve sessizliğin burada." /></Reveal>
          <Stagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {AUDIENCE.map((a) => (
              <Item key={a.t} className="h-full">
                <article className="flex h-full flex-col gap-4 rounded-[28px] bg-paper p-7">
                  <span className="flex size-12 items-center justify-center rounded-full bg-white text-brand"><a.I size={22} aria-hidden="true" /></span>
                  <h3 className="text-[21px] font-semibold leading-snug tracking-[-0.02em]">{a.t}</h3>
                  <p className="text-[15px] leading-relaxed text-muted">{a.x}</p>
                  <div className="mt-auto flex flex-wrap gap-1.5 pt-1">{a.c.map((c) => <span key={c} className="rounded-full bg-white px-2.5 py-1 text-[12.5px] text-muted">{c}</span>)}</div>
                  {a.href && <More href={a.href} className="text-[15px]">{a.l}</More>}
                </article>
              </Item>
            ))}
          </Stagger>
        </Wrap>
      </section>

      {/* BENTO */}
      <section id="neden" className="pb-28 sm:pb-36">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead deg={45} eyebrow="Neden Pusula" title={<>Odaklanmak için <Hl>her şey.</Hl></>} /></Reveal>
          <Stagger className="grid gap-5 md:auto-rows-[minmax(380px,auto)] md:grid-cols-3">
            <Item className="relative min-h-[360px] overflow-hidden rounded-[28px] bg-night text-white md:col-span-2">
              <Image src="/img/odak-2.webp" alt="" fill sizes="(max-width: 768px) 100vw, 740px" quality={90} className="object-cover opacity-80" />
              <div className="absolute inset-0 bg-gradient-to-br from-black/80 via-black/30 to-transparent" />
              <div className="relative flex flex-col gap-2 p-8 sm:p-10">
                <span className="text-[15px] font-semibold text-white/70">Odak Salonu</span>
                <h3 className="display max-w-[440px] text-[32px] leading-[1.08] sm:text-[40px]">Gerçek sessizlik.</h3>
                <p className="max-w-[400px] text-[17px] leading-snug text-white/75">Konuşma yok, telefon sessizde. Görüşmeler dışarıda.</p>
              </div>
            </Item>
            <Item className="flex flex-col justify-between gap-8 rounded-[28px] bg-paper p-8 sm:p-10">
              <div className="flex flex-col gap-2">
                <span className="text-[15px] font-semibold text-subtle">QR ile giriş-çıkış</span>
                <h3 className="display text-[28px] leading-[1.1]">Her dakikan sayılır.</h3>
              </div>
              <div className="flex flex-col gap-1">
                <span className="num whitespace-nowrap text-[36px] leading-none text-brand sm:text-[32px] lg:text-[38px]"><CountUp minutes={252} /></span>
                <span className="text-[15px] text-muted">bugün çalıştın. Haftanı da görürsün.</span>
                <span className="pt-1 text-[12px] text-subtle">Örnek görünüm</span>
              </div>
            </Item>
            <Item className="relative flex flex-col justify-between gap-8 rounded-[28px] bg-paper p-8 sm:p-10">
              <div className="flex flex-col gap-2">
                <span className="text-[15px] font-semibold text-subtle">Masa rezervasyonu</span>
                <h3 className="display text-[28px] leading-[1.1]">Masan seni bekler.</h3>
              </div>
              <MiniSeats />
              <More href="/rezervasyon" className="relative z-20">Masanı seç</More>
            </Item>
            <Item className="relative flex flex-col justify-between gap-8 overflow-hidden rounded-[28px] bg-night p-8 text-white sm:p-10">
              <div className="flex flex-col gap-2">
                <span className="text-[15px] font-semibold text-white/60">Deneme Kulübü</span>
                <h3 className="display text-[28px] leading-[1.1]">Sınavdan önce, sınavı yaşa.</h3>
              </div>
              <div className="flex flex-col gap-1">
                <span className="num text-[56px] leading-none text-accent">{s.deneme?.tyt || "10.15"}</span>
                <span className="text-[15px] text-white/65">Gerçek sınav saatinde, gözetmenli salonda.</span>
              </div>
              <More href="/deneme-kulubu" light className="relative z-20">Kulübü incele</More>
            </Item>
            <Item className="relative min-h-[360px] overflow-hidden rounded-[28px] bg-night text-white">
              <Image src="/img/bar.webp" alt="" fill sizes="(max-width: 768px) 100vw, 370px" quality={90} className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1.5 p-8 sm:p-10">
                <span className="text-[15px] font-semibold text-white/70">Kahve barı</span>
                <h3 className="display text-[28px] leading-[1.1]">Kahve bizden.</h3>
                <p className="text-[15px] text-white/75">Çay, filtre kahve, latte. Üyelere her gün bir ikram; {closing}&apos;a kadar açığız.</p>
                {s.show_menu && <More href="/menu" light className="relative z-20 pt-1 text-[15px]">Menüye bak</More>}
              </div>
            </Item>
          </Stagger>
        </Wrap>
      </section>

      {/* ALANLAR */}
      <section id="alanlar" className="bg-white pb-28 sm:pb-36">
        <Wrap className="mb-12"><Reveal><SectionHead deg={90} eyebrow="Salon" title={<>Her ruh hâline <Hl>bir masa.</Hl></>} lead="Sessiz salonda odaklan, Meydan'da arkadaşınla soru çöz, molada kahveni al." /></Reveal></Wrap>
        <SpaceCarousel odak={cap.odak} meydan={cap.meydan} />
      </section>

      {/* NASIL */}
      <section className="border-t border-line py-28 sm:py-36">
        <Wrap className="flex flex-col gap-16">
          <Reveal><SectionHead center deg={120} eyebrow="Nasıl çalışır" title="Üç adımda masandasın." /></Reveal>
          <Stagger className="grid gap-12 text-center md:grid-cols-3 md:gap-8" gap={0.12}>
            {[["Paketini al.", "Kasada ya da ön kayıtla. Üyeliğin QR kodla tanımlanır: kart ya da telefon."], ["QR'ını okut.", "Girişte okut, ikramını al. Odak ya da Meydan, yerini sen seç ya da önceden ayır."], ["Çıkışta tekrar okut.", "Bugün kaç saat çalıştığın kaydedilir. Haftanı gör, hedefini büyüt."]].map(([t, x], i) => (
              <Item key={t} className="flex flex-col items-center gap-3">
                <span className="num text-[44px] leading-none text-brand">0{i + 1}</span>
                <h3 className="text-[21px] font-semibold tracking-[-0.02em]">{t}</h3>
                <p className="max-w-[300px] text-[17px] leading-relaxed text-muted">{x}</p>
              </Item>
            ))}
          </Stagger>
        </Wrap>
      </section>

      {/* FİYATLAR */}
      <section id="fiyatlar" className="bg-paper py-28 sm:py-36">
        <Wrap className="flex flex-col gap-12">
          <Reveal><SectionHead center deg={150} eyebrow="Fiyatlar" title={<>Ne kadar gelirsen, <Hl>o kadar ucuz.</Hl></>} lead="Tüm fiyatlara KDV dahil. Nakit, kart ve havale geçerli." /></Reveal>
          <Reveal><PriceSwitch packages={d.packages} /></Reveal>
          {(locker || photocopy || s.show_menu) && (
            <Reveal className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[15px] text-muted">
              {locker && <span>Kişisel dolap <b className="font-semibold text-ink">{tl(locker.price)}</b> / ay</span>}
              {photocopy && <span>{photocopy.name} <b className="font-semibold text-ink">{tl(photocopy.price)}</b>{photocopy.member_price != null ? ` · üyeye ${tl(photocopy.member_price)}` : ""}</span>}
              {s.show_menu && <More href="/menu" className="text-[15px]">Menünün tamamı</More>}
            </Reveal>
          )}
        </Wrap>
      </section>

      {/* DENEME KULÜBÜ */}
      <section id="deneme" className="bg-night py-28 text-white sm:py-36">
        <Wrap className="flex flex-col items-center gap-16">
          <Reveal><SectionHead center light deg={180} eyebrow="Deneme Kulübü" title={<>Deneme günü.<br /><span className="text-white/45">Gerçek sınavın provası.</span></>} lead="YKS ve LGS adayları için gözetmenli salonda deneme. Sezonluk kulübe yazıl ya da her denemeye tek tek gir." /></Reveal>
          <Stagger className="grid w-full gap-10 text-center sm:grid-cols-3">
            {[[s.deneme?.tyt || "10.15", "TYT pazar, LGS cumartesi " + (s.deneme?.lgs || "10.00")], ["75 dk", "Telefonlar kutuda, ilk 75 dakika çıkış yok"], ["48 sa", "İçinde net, konu analizi ve Ardahan sıralaması"]].map(([a, b]) => (
              <Item key={a} className="flex flex-col items-center gap-2"><span className="num text-[44px] leading-none text-accent sm:text-[52px]">{a}</span><span className="max-w-[260px] text-[16px] text-white/65">{b}</span></Item>
            ))}
          </Stagger>
          <Reveal className="w-full max-w-[760px] border-t border-white/15">
            {s.deneme?.single_price && <Row a="Tek deneme" b={tl(s.deneme.single_price)} c="Net sonucu ve Ardahan içi sıralama" />}
            {club.map((p) => <Row key={p.code} a={p.name} b={tl(p.price)} c={p.blurb ?? (p.kind === "combo" ? "Yıllık giriş + sezonluk kulüp" : "Eylül–Haziran, analiz karnesi ve gelişim grafiği")} />)}
          </Reveal>
          {nextExams.length > 0 && <Reveal className="flex w-full flex-col gap-5"><h3 className="text-center text-[15px] font-semibold uppercase tracking-[0.12em] text-white/50">Yaklaşan denemeler</h3><UpcomingExams exams={nextExams} dark /></Reveal>}
          <Reveal className="flex flex-wrap items-center justify-center gap-x-7 gap-y-4"><Btn href="/deneme-takvimi" kind="yellow" big>Deneme takvimi</Btn><More href="/deneme-kulubu" light>Deneme Kulübü</More></Reveal>
        </Wrap>
      </section>

      {/* DİJİTAL PAKETLER */}
      {digital.length > 0 && (
        <section id="dijital" className="py-28 sm:py-36">
          <Wrap className="flex flex-col gap-12">
            <Reveal className="flex flex-wrap items-end justify-between gap-6"><SectionHead deg={160} eyebrow="Dijital paketler" title={<>Masan burada, <Hl>dersin cebinde.</Hl></>} lead={`${digital.map((x) => x.name).join(" ve ")} paketleri Pusula'da: kuruma özel fiyat, kitap teslimi ve çalışacak sessiz bir masa.`} /><More href="/dijital-paketler">Ayrıntılar</More></Reveal>
            <Reveal><DigitalGrid items={digital} compact /></Reveal>
          </Wrap>
        </section>
      )}

      {/* ETKİNLİKLER */}
      {d.events.length > 0 && (
        <section className="py-28 sm:py-36">
          <Wrap className="flex flex-col gap-12">
            <Reveal className="flex flex-wrap items-end justify-between gap-6"><SectionHead deg={200} eyebrow="Etkinlikler" title="Yakında Pusula'da." /><More href="/etkinlikler">Tümünü gör</More></Reveal>
            <Stagger className="grid gap-5 lg:grid-cols-2">{d.events.slice(0, 4).map((e) => <Item key={e.id} className="h-full"><EventCard e={e} /></Item>)}</Stagger>
          </Wrap>
        </section>
      )}

      {/* GÜVEN */}
      <section id="veliler" className="py-28 sm:py-36">
        <Wrap className="flex flex-col gap-14">
          <Reveal><SectionHead center deg={225} eyebrow="Veliler ve kurallar" title={<>Güvenli. Düzenli. <Hl>Sessiz.</Hl></>} lead="Pusula bir eğitim kurumu değil, bir çalışma yeri. Ders anlatılmaz; herkes kendi çalışmasını sessiz ve denetimli bir ortamda yapar." /></Reveal>
          <div className="grid gap-5 lg:grid-cols-2">
            <Reveal className="flex flex-col gap-8 rounded-[28px] bg-paper p-8 sm:p-10">
              <h3 className="text-[24px] font-semibold tracking-[-0.02em]">Veliler için</h3>
              <ul className="flex flex-col gap-6">
                {[[QrCode, "Giriş ve çıkış kayıtlı", "Çocuğunuzun ne zaman geldiği ve çıktığı QR ile kaydedilir."], [BellRing, "22.00 sonrası veli onayı", "18 yaş altı üyeler 22.00'den sonra yalnızca veli onayıyla kalır."], [BarChart3, "Deneme sonuçları size de gelir", "Analiz karnesi 48 saat içinde öğrenciye ve veliye gönderilir."], [ShieldCheck, "Az veri, açık kurallar", "Ad, telefon ve sınav türü yeterli. Kimlik bilgisi kaydedilmez."]].map(([I, t, x]) => <Li key={t as string} I={I as typeof QrCode} t={t as string} x={x as string} />)}
              </ul>
              <div className="mt-auto"><More href={waLink(s.whatsapp, "Merhaba, veli olarak bilgi almak istiyorum.")} external>Veli olarak bilgi al</More></div>
            </Reveal>
            <Reveal delay={0.08} className="flex flex-col gap-8 rounded-[28px] bg-paper p-8 sm:p-10">
              <h3 className="text-[24px] font-semibold tracking-[-0.02em]">Salon kuralları</h3>
              <ul className="grid gap-6 sm:grid-cols-2">
                {[[VolumeX, "Odak'ta tam sessizlik", "İkinci uyarıda Meydan'a davet edilirsin."], [Smartphone, "Telefon sessizde", "Görüşmeler salon dışında."], [GlassWater, "Odak'ta kapaklı içecek", "Meydan ve molada serbest."], [CalendarClock, "Boş masa 30 dakika", "Yemek molası 60 dakika."], [UtensilsCrossed, "Dışarıdan yemek yok", "Su ve termos serbest."], [CreditCard, "Üyelik kişiye özel", "Başkasına kullandırılamaz."]].map(([I, t, x]) => <Li key={t as string} I={I as typeof QrCode} t={t as string} x={x as string} />)}
              </ul>
            </Reveal>
          </div>
        </Wrap>
      </section>

      {/* SIRALAMA */}
      {s.show_leaderboard && d.leaderboard.length > 0 && (
        <section className="bg-paper py-28 sm:py-36">
          <Wrap className="grid items-center gap-12 lg:grid-cols-2">
            <Reveal><SectionHead eyebrow="Bu hafta" title="Bugün kaç saat?" lead="Bu haftanın en çok çalışanları. Yalnızca izin veren üyeler; ad ve soyadın baş harfi." /></Reveal>
            <Stagger className="flex flex-col gap-2">
              {d.leaderboard.map((l, i) => (
                <Item key={l.name + i}><div className="flex items-center gap-4 rounded-2xl bg-white px-5 py-4">
                  <span className={`flex size-10 items-center justify-center rounded-full text-[15px] font-semibold ${i === 0 ? "bg-brand text-white" : "bg-paper"}`}>{i === 0 ? <Trophy size={18} aria-hidden="true" /> : i + 1}</span>
                  <span className="flex-1 text-[17px] font-medium">{l.name}{l.exam && <span className="ml-2 text-[13px] text-subtle">{l.exam}</span>}</span>
                  <span className="tnum text-[17px] font-semibold">{hm(l.minutes)}</span>
                </div></Item>
              ))}
            </Stagger>
          </Wrap>
        </section>
      )}

      {/* GERÇEK FOTOĞRAFLAR (panelden eklenince) */}
      {d.gallery.length > 0 && (
        <section id="galeri" className="py-28 sm:py-36">
          <Wrap className="flex flex-col gap-10"><Reveal><SectionHead eyebrow="Mekân" title="Pusula'ya bir bakış." /></Reveal><Gallery items={d.gallery} /></Wrap>
        </section>
      )}

      {/* BLOG */}
      {blog.length > 0 && (
        <section className="border-t border-line py-28 sm:py-36">
          <Wrap className="flex flex-col gap-12">
            <Reveal className="flex flex-wrap items-end justify-between gap-6"><SectionHead deg={250} eyebrow="Pusula Blog" title={<>Daha iyi çalışmak <Hl>için.</Hl></>} lead="Odaklanma, çalışma planı ve deneme analizi üzerine kısa, uygulanabilir yazılar." /><More href="/blog">Tüm yazılar</More></Reveal>
            <Stagger className="grid gap-5 md:grid-cols-3">{blog.map((p) => <Item key={p.slug} className="h-full"><PostCard p={p} /></Item>)}</Stagger>
          </Wrap>
        </section>
      )}

      {/* SSS */}
      {d.faqs.length > 0 && (
        <section id="sss" className="border-t border-line py-28 sm:py-36">
          <Wrap className="flex max-w-[860px] flex-col gap-12">
            <Reveal><SectionHead center deg={270} eyebrow="Sorular" title="Sık sorulanlar." /></Reveal>
            <Reveal><Faq items={d.faqs} /></Reveal>
            <Reveal className="text-center"><More href={waLink(s.whatsapp)} external>Cevabı yok mu? WhatsApp&apos;tan sor</More></Reveal>
          </Wrap>
        </section>
      )}

      {/* ÖN KAYIT */}
      <section id="onkayit" className="bg-paper py-28 sm:py-36">
        <Wrap className="grid items-start gap-14 lg:grid-cols-[1fr_1.3fr]">
          <Reveal className="flex flex-col gap-10 lg:sticky lg:top-24">
            <div id="iletisim"><SectionHead deg={360} eyebrow="Hedef" title={<>Yerini <Hl>şimdiden</Hl> ayır.</>} lead={s.banner?.active && s.banner.text ? s.banner.text : undefined} /></div>
            <ul className="flex flex-col gap-6">
              {s.phone && <Info icon={<Phone size={19} aria-hidden="true" />} t="Telefon" v={<a href={telLink(s.phone)} className="hover:underline">{s.phone}</a>} />}
              <Info icon={<MessageCircle size={19} aria-hidden="true" />} t="WhatsApp" v={<a href={waLink(s.whatsapp)} target="_blank" rel="noreferrer" className="hover:underline">Mesaj gönder</a>} />
              <Info icon={<MapPin size={19} aria-hidden="true" />} t="Adres" v={s.address ? (s.map_url ? <a href={s.map_url} target="_blank" rel="noreferrer" className="hover:underline">{s.address}</a> : s.address) : "Ardahan merkez · adres çok yakında"} />
              <Info icon={<Clock size={19} aria-hidden="true" />} t="Çalışma saatleri" v={<>Hafta içi {s.hours_weekday} · Hafta sonu {s.hours_weekend}</>} sub={s.hours_note} />
            </ul>
          </Reveal>
          <Reveal delay={0.08}>
            {s.form_open ? <LeadForm exams={s.exams} packages={interests} note={s.form_note} /> : (
              <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 rounded-[28px] bg-white p-9 text-center"><h3 className="display text-[28px]">Ön kayıt şu an kapalı.</h3><p className="text-muted">Bilgi almak için WhatsApp&apos;tan yazabilirsin.</p><Btn href={waLink(s.whatsapp)} external>WhatsApp&apos;tan yaz</Btn></div>
            )}
          </Reveal>
        </Wrap>
      </section>
    </>
  );
}

function Row({ a, b, c }: { a: string; b: string; c: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-white/15 py-6">
      <span className="flex max-w-[440px] flex-col gap-1"><strong className="text-[19px] font-semibold">{a}</strong><span className="text-[15px] text-white/55">{c}</span></span>
      <span className="text-[24px] font-semibold tracking-[-0.02em]">{b}</span>
    </div>
  );
}
function Li({ I, t, x }: { I: typeof QrCode; t: string; x: string }) {
  return <li className="flex items-start gap-4"><I size={22} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" /><span className="flex flex-col gap-0.5"><strong className="text-[17px] font-semibold">{t}</strong><span className="text-[15px] leading-relaxed text-muted">{x}</span></span></li>;
}
function Info({ icon, t, v, sub }: { icon: React.ReactNode; t: string; v: React.ReactNode; sub?: string }) {
  return (
    <li className="flex items-start gap-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-brand">{icon}</span>
      <span className="flex flex-col gap-0.5"><span className="text-[13px] text-subtle">{t}</span><strong className="text-[17px] font-medium leading-snug">{v}</strong>{sub && <span className="text-[13px] text-subtle">{sub}</span>}</span>
    </li>
  );
}
