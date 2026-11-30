import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { PrintButton } from "@/components/print-button";
import { date } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Kart({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: m } = await supabase.from("member_overview").select("full_name, member_no, qr_secret, exam, package_name, ends_on").eq("id", id).maybeSingle();
  if (!m) notFound();
  const svg = await QRCode.toString("P:" + m.qr_secret, { type: "svg", margin: 0, color: { dark: "#0D0F1A", light: "#FFFFFF" } });
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-paper p-8 print:block print:min-h-0 print:bg-white print:p-0">
      <style>{`@page { size: 85.6mm 54mm; margin: 0 } @media print { body { background: #fff } }`}</style>
      <div className="flex items-center gap-3 print:hidden"><a href={`/uyeler/${id}`} className="text-[14px] font-semibold text-brand">← Üye kartına dön</a><PrintButton label="Kartı yazdır" /></div>
      <article className="relative flex h-[54mm] w-[85.6mm] overflow-hidden rounded-[3.2mm] bg-[#2F5BFF] text-white shadow-pop print:rounded-none print:shadow-none" style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
        <svg viewBox="0 0 54 52" className="pointer-events-none absolute -bottom-[10mm] -left-[8mm] h-[44mm] text-white/[0.08]" aria-hidden="true"><polygon fill="currentColor" points="27,0 54,52 36,52 27,32 18,52 0,52" /></svg>
        <div className="relative flex flex-1 flex-col justify-between p-[4.5mm]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-beyaz.svg" alt="Pusula" className="h-[5.2mm] w-auto self-start" />
          <div className="flex flex-col gap-[1mm]">
            <span className="text-[2.4mm] font-semibold tracking-[0.18em] text-[#FFD23F]">ÜYE</span>
            <span className="text-[4.2mm] font-semibold leading-tight">{m.full_name}</span>
            <span className="tnum text-[2.8mm] text-white/85">No {m.member_no}{m.exam ? ` · ${m.exam}` : ""}</span>
          </div>
          <span className="text-[2.3mm] text-white/75">Hedefine yol al.{m.ends_on ? ` · ${date(m.ends_on)}` : ""}</span>
        </div>
        <div className="relative flex w-[33mm] items-center justify-center pr-[4.5mm]">
          <div className="rounded-[2mm] bg-white p-[2mm]"><div className="size-[24mm] [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} /></div>
        </div>
      </article>
      <p className="max-w-sm text-center text-[13px] text-muted print:hidden">Kart yazıcısında 85,6 × 54 mm (kredi kartı) boyutunda basılır. Normal yazıcıda %100 ölçekle yazdırıp kesebilirsiniz.</p>
    </main>
  );
}
