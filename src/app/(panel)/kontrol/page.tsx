import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { CHECKLISTS, type ChecklistItem } from "@/lib/checklists";
import { date, time, todayISO } from "@/lib/format";
import { toggleItem } from "./actions";

export const dynamic = "force-dynamic";

export default async function Kontrol() {
  const supabase = await createClient();
  const today = todayISO();
  const { data: runs } = await supabase.from("checklist_runs").select("kind, items").eq("run_date", today);
  const lists = (["opening", "closing"] as const).map((kind) => {
    const saved = runs?.find((r) => r.kind === kind)?.items as ChecklistItem[] | undefined;
    return { kind, items: saved ?? CHECKLISTS[kind].map((label) => ({ label, done: false })) };
  });
  return (
    <>
      <PageHeader title="Kontrol listesi" sub={date(today, { weekday: "long", day: "numeric", month: "long" })} />
      <div className="grid items-start gap-4 [grid-template-columns:repeat(auto-fit,minmax(380px,1fr))]">
        {lists.map(({ kind, items }) => (
          <Card key={kind}>
            <CardTitle right={<span className="text-sm text-muted">{items.filter((i) => i.done).length} / {items.length}</span>}>{kind === "opening" ? "Açılış" : "Kapanış"}</CardTitle>
            <ul className="flex flex-col">
              {items.map((it, i) => (
                <li key={i} className="border-b border-soft last:border-0">
                  <form action={toggleItem}>
                    <input type="hidden" name="kind" value={kind} /><input type="hidden" name="date" value={today} /><input type="hidden" name="idx" value={i} />
                    <button aria-pressed={it.done} className="flex w-full items-start gap-3 py-3 text-left">
                      <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border-2 ${it.done ? "border-brand bg-brand text-white" : "border-line"}`} aria-hidden="true">{it.done ? "✓" : ""}</span>
                      <span className="flex flex-col"><span className={`text-[15px] ${it.done ? "text-muted line-through" : ""}`}>{it.label}</span>
                        {it.done && <span className="text-[12.5px] text-muted">{it.by} · {time(it.at)}</span>}</span>
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </>
  );
}
