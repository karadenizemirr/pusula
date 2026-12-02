import { Btn, Wrap } from "@/components/ui";
export default function NotFound() {
  return (
    <section className="py-28"><Wrap className="flex flex-col items-center gap-6 text-center">
      <span className="display text-[96px] leading-none text-brand">404</span>
      <h1 className="display text-[32px]">Bu sayfa yolunu kaybetmiş.</h1>
      <p className="max-w-[420px] text-muted">Aradığın sayfa taşınmış ya da hiç olmamış olabilir. Pusula seni ana sayfaya götürsün.</p>
      <Btn href="/" arrow>Ana sayfaya dön</Btn>
    </Wrap></section>
  );
}
