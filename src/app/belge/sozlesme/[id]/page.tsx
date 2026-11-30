import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { date, payLabel, tl } from "@/lib/format";
import { Doc, Sign } from "../../doc";

export const dynamic = "force-dynamic";

export default async function Sozlesme({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: s } = await supabase.from("memberships").select("id, total, list_price, discount_pct, payment, installments, starts_on, ends_on, freeze_days_left, created_at, packages(name, code, freeze_days), members!memberships_member_id_fkey(id, full_name, phone, member_no, birth_year, guardian_phone), payment_plans(seq, due_on, amount)").eq("id", id).maybeSingle();
  if (!s) notFound();
  const m = s.members as unknown as { id: string; full_name: string; phone: string; member_no: number; birth_year: number | null; guardian_phone: string | null };
  const p = s.packages as unknown as { name: string; code: string; freeze_days: number };
  const plan = ((s.payment_plans as unknown as { seq: number; due_on: string; amount: number }[]) ?? []).sort((a, b) => a.seq - b.seq);
  const minor = m.birth_year && new Date().getFullYear() - m.birth_year < 18;
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <tr><td className="w-[42%] border border-line px-2.5 py-1.5 font-semibold">{k}</td><td className="border border-line px-2.5 py-1.5">{v}</td></tr>;
  return (
    <Doc back={`/uyeler/${m.id}`} title="Üyelik Sözleşmesi">
      <p>İşbu sözleşme, Pusula Kütüphane &amp; Kafe (&quot;Pusula&quot;) ile aşağıda bilgileri yazılı üye arasında, Pusula çalışma alanlarının kullanımına ilişkin koşulları belirlemek için düzenlenmiştir.</p>
      <table className="my-4 w-full border-collapse text-[10pt]"><tbody>
        <Row k="Üye" v={`${m.full_name} · üye no ${m.member_no}`} />
        <Row k="Telefon" v={m.phone} />
        {minor && <Row k="Veli telefonu" v={m.guardian_phone ?? "—"} />}
        <Row k="Paket" v={p.name} />
        <Row k="Geçerlilik" v={`${date(s.starts_on)} – ${date(s.ends_on)}`} />
        <Row k="Liste fiyatı / indirim" v={`${tl(s.list_price)}${Number(s.discount_pct) ? ` · %${Number(s.discount_pct)} indirim` : ""}`} />
        <Row k="Ödenecek tutar (KDV dahil)" v={<b>{tl(s.total)}</b>} />
        <Row k="Ödeme" v={`${payLabel[s.payment]}${s.installments > 1 ? ` · ${s.installments} taksit` : " · peşin"}`} />
        <Row k="Dondurma hakkı" v={p.freeze_days ? `Toplam ${p.freeze_days} gün, en az 3 günlük parçalar` : "Yok"} />
      </tbody></table>
      {plan.length > 0 && <><b>Ödeme planı</b><div className="my-2 grid grid-cols-5 gap-1 text-[9pt]">{plan.map((x) => <span key={x.seq} className="border border-line px-1.5 py-1">{x.seq}. {date(x.due_on, { day: "2-digit", month: "2-digit", year: "2-digit" })} · {tl(x.amount)}</span>)}</div></>}
      <b>Kullanım koşulları</b>
      <ol className="ml-5 list-decimal space-y-1">
        <li>Üyelik kişiye özeldir ve devredilemez. Girişte ve çıkışta üye QR kodu ya da üye numarası okutulur. Başkasına kullandırılması hâlinde ilk seferde uyarı verilir, tekrarında üyelik iadesiz iptal edilir.</li>
        <li>Odak Salonu&apos;nda tam sessizlik esastır; telefon sessizde tutulur, görüşmeler salon dışında yapılır. Odak Salonu&apos;nda yalnızca kapaklı içecek tüketilir. Dışarıdan yemek getirilmez.</li>
        <li>Masalar önceden ayrılmaz. 30 dakikadan uzun boş bırakılan masadaki eşyalar personelce rafa alınır; yemek molası 60 dakikadır.</li>
        <li>Pusula, kişisel eşyaların kaybından sorumlu değildir; değerli eşyalar için kiralık dolap kullanılabilir.</li>
        <li>Deneme günlerinde Odak Salonu sabah saatlerinde sınav salonu olarak kullanılabilir; bu durum en az bir hafta önceden duyurulur.</li>
        {minor && <li>18 yaşından küçük üyeler gece 22.00&apos;den sonra yalnızca veli onayıyla kalabilir. Veli, üyenin giriş-çıkış bilgisinin kendisiyle paylaşılmasını kabul eder.</li>}
      </ol>
      <b className="mt-3 block">Dondurma, iptal ve iade</b>
      <ol className="ml-5 list-decimal space-y-1">
        <li>Satın alma sonrası 3 gün içinde ve hiç kullanılmamışsa ödenen tutarın tamamı iade edilir.</li>
        <li>Yıllık pakette iptal hâlinde, kullanılan aylar aylık paket fiyatı (5.000 ₺) üzerinden hesaplanarak tahsil edilen tutardan düşülür, kalan iade edilir. Aylık pakette 3 günden sonra iade yapılmaz.</li>
        <li>Fiyatlar yılda iki kez (Ocak ve Eylül) güncellenebilir; satın alınmış paketler bitene kadar eski fiyatla sürer.</li>
        <li>Tüketicinin yasal hakları (cayma hakkı dahil) saklıdır.</li>
      </ol>
      <p className="mt-3">Üye, kişisel verilerinin işlenmesine ilişkin aydınlatma metnini okuduğunu, kurallara uyacağını kabul eder. Bu sözleşme {date(s.created_at)} tarihinde iki nüsha olarak düzenlenmiştir.</p>
      <Sign left={minor ? "Üye ve veli" : "Üye"} right="Pusula adına" />
    </Doc>
  );
}
