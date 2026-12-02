import { Wrap } from "./ui";
export function Legal({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <article className="py-16 sm:py-20">
      <Wrap className="flex max-w-[820px] flex-col gap-6">
        <h1 className="display text-[34px] leading-[1.1] sm:text-[46px]">{title}</h1>
        <p className="text-[14px] text-muted">Son güncelleme: {updated}</p>
        <div className="prose-pusula">{children}</div>
      </Wrap>
    </article>
  );
}
