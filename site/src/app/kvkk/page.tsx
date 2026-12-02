import type { Metadata } from "next";
import { Legal } from "@/components/legal";
export const metadata: Metadata = { title: "KVKK aydınlatma metni", alternates: { canonical: "/kvkk" } };
export default function Kvkk() {
  return (
    <Legal title="KVKK aydınlatma metni" updated="Aralık 2026">
      <p><strong>Veri sorumlusu:</strong> Pusula Kütüphane &amp; Kafe, Ardahan. 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında sizi bilgilendiririz.</p>
      <h2>Bu sitede hangi verileri topluyoruz?</h2>
      <ul>
        <li>Ön kayıt formunda: ad soyad, telefon, hazırlandığınız sınav, ilgilendiğiniz paket ve isteğe bağlı olarak veli telefonu.</li>
        <li>Etkinlik kaydında: ad soyad ve telefon.</li>
        <li>Ziyaret istatistiği: hangi sayfanın görüntülendiği ve sizi siteye yönlendiren alan adı. IP adresi, çerez kimliği ya da cihaz bilgisi saklanmaz.</li>
      </ul>
      <h2>Amaç ve hukuki sebep</h2>
      <p>Verileriniz, talebiniz üzerine sizinle iletişime geçmek, üyelik ve etkinlik başvurunuzu almak ve sitemizin hangi bölümlerinin kullanıldığını ölçmek amacıyla; KVKK m.5/2 (c) sözleşmenin kurulması ile doğrudan ilgili olması ve (f) meşru menfaat hukuki sebeplerine dayanılarak işlenir.</p>
      <h2>Aktarım ve saklama</h2>
      <p>Veriler, yazılım altyapısı ve barındırma hizmeti aldığımız tedarikçilerde saklanır; bu tedarikçilerin sunucuları yurt dışında bulunabilir. Veriler pazarlama amacıyla üçüncü kişilerle paylaşılmaz. Üye olmayan ön kayıtlar en fazla 1 yıl, etkinlik kayıtları etkinlikten sonra en fazla 6 ay saklanır; ardından silinir ya da anonimleştirilir.</p>
      <h2>Haklarınız</h2>
      <p>KVKK m.11 uyarınca verilerinize erişme, düzeltilmesini veya silinmesini isteme ve işlemeye itiraz etme haklarınız vardır. Başvurularınızı kasaya yazılı olarak ya da WhatsApp hattımız üzerinden iletebilirsiniz.</p>
    </Legal>
  );
}
