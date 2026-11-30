import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { date } from "@/lib/format";
import { Doc, Sign } from "../../doc";

export const dynamic = "force-dynamic";

export default async function Kvkk({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: m } = await supabase.from("members").select("id, full_name, member_no, phone, birth_year, ranking_consent, kvkk_accepted_at").eq("id", id).maybeSingle();
  if (!m) notFound();
  const minor = m.birth_year && new Date().getFullYear() - m.birth_year < 18;
  return (
    <Doc back={`/uyeler/${m.id}`} title="KVKK Aydınlatma Metni ve Açık Rıza">
      <p><b>Veri sorumlusu:</b> Pusula Kütüphane &amp; Kafe, Ardahan. 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında sizi bilgilendiririz.</p>
      <b className="mt-3 block">İşlenen veriler</b>
      <p>Ad soyad, telefon, doğum yılı, hazırlandığınız sınav, 18 yaş altı üyelerde veli telefonu; giriş-çıkış saatleri; satın alınan paketler ve ödeme kayıtları; güvenlik amacıyla ortak alanlarda kamera kayıtları. T.C. kimlik numarası alınmaz.</p>
      <b className="mt-3 block">Amaçlar ve hukuki sebep</b>
      <p>Üyelik sözleşmesinin kurulması ve ifası (giriş kontrolü, paket ve ödeme takibi), yasal yükümlülükler (fatura, muhasebe), mekân güvenliği ve meşru menfaat (doluluk ve hizmet kalitesinin ölçülmesi) amaçlarıyla, KVKK m.5/2 (c), (ç) ve (f) uyarınca işlenir.</p>
      <b className="mt-3 block">Aktarım ve saklama</b>
      <p>Veriler; yazılım altyapısı ve barındırma hizmeti aldığımız tedarikçilerle (yurt dışında sunucu bulunabilir), mali müşavir ve yetkili kamu kurumlarıyla, yalnızca amaçla sınırlı olarak paylaşılır. Üyelik bittikten sonra yasal saklama süreleri boyunca tutulur, sonra silinir ya da anonimleştirilir. Kamera kayıtları en fazla 30 gün saklanır.</p>
      <b className="mt-3 block">Haklarınız</b>
      <p>KVKK m.11 uyarınca verilerinize erişme, düzeltilmesini, silinmesini isteme ve işlemeye itiraz etme haklarınız vardır. Başvurularınızı kasaya yazılı olarak ya da WhatsApp hattımız üzerinden iletebilirsiniz.</p>
      <b className="mt-4 block">Açık rıza (isteğe bağlı)</b>
      <div className="mt-1.5 flex flex-col gap-1.5">
        <span>{m.ranking_consent ? "☒" : "☐"} Adımın ve soyadımın baş harfinin salon ekranındaki &quot;Bugün kaç saat?&quot; sıralamasında gösterilmesine rıza veriyorum.</span>
        <span>☐ Kampanya ve etkinlik duyurularının WhatsApp üzerinden gönderilmesine rıza veriyorum.</span>
      </div>
      <p className="mt-4">{m.full_name} (üye no {m.member_no}) olarak yukarıdaki aydınlatma metnini okudum ve anladım.{m.kvkk_accepted_at ? ` Panel kaydı: ${date(m.kvkk_accepted_at)}.` : ""}</p>
      <Sign left={minor ? "Üye ve veli" : "Üye"} right="Pusula adına" />
    </Doc>
  );
}
