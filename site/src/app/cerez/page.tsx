import type { Metadata } from "next";
import { Legal } from "@/components/legal";
export const metadata: Metadata = { title: "Çerez politikası", alternates: { canonical: "/cerez" } };
export default function Cerez() {
  return (
    <Legal title="Çerez politikası" updated="Aralık 2026">
      <p>Bu site reklam, takip ya da profil çıkarma amaçlı çerez kullanmaz. Üçüncü taraf analiz araçları yüklenmez.</p>
      <p>Hangi sayfaların kaç kez görüntülendiğini ölçmek için sayfa adresi ve yönlendiren alan adı, kişiyi tanımlamayan biçimde kaydedilir. Bunun için tarayıcınıza herhangi bir çerez yazılmaz.</p>
      <p>Sitedeki bağlantılardan WhatsApp, Instagram ya da harita gibi başka bir hizmete geçtiğinizde, o hizmetin kendi çerez politikası geçerlidir.</p>
    </Legal>
  );
}
