import { PrintButton } from "@/components/print-button";

export function Doc({ back, title, children }: { back: string; title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center gap-6 bg-paper p-8 print:block print:bg-white print:p-0">
      <style>{`@page { size: A4; margin: 16mm 16mm 18mm } @media print { body { background: #fff } }`}</style>
      <div className="flex items-center gap-3 print:hidden"><a href={back} className="text-[14px] font-semibold text-brand">← Geri</a><PrintButton label="Yazdır / PDF" /></div>
      <article className="w-[210mm] max-w-full bg-white p-[16mm] text-[10.5pt] leading-[1.55] text-ink shadow-pop print:w-auto print:p-0 print:shadow-none">
        <header className="mb-5 flex items-end justify-between border-b-2 border-ink pb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Pusula" className="h-8 w-auto" />
          <div className="text-right"><div className="text-[13pt] font-semibold">{title}</div><div className="text-[9pt] text-muted">Pusula Kütüphane &amp; Kafe · Ardahan</div></div>
        </header>
        {children}
        <p className="mt-6 border-t border-line pt-2 text-[8pt] text-subtle print:hidden">Taslak metindir; kullanmadan önce bir avukata okutun.</p>
      </article>
    </main>
  );
}
export const Sign = ({ left, right }: { left: string; right: string }) => (
  <div className="mt-10 grid grid-cols-2 gap-10 text-[10pt]">
    {[left, right].map((l) => <div key={l} className="flex flex-col gap-10"><span className="font-semibold">{l}</span><span className="border-t border-ink pt-1 text-muted">Ad soyad · imza · tarih</span></div>)}
  </div>
);
