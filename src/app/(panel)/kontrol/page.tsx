import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle, PageHeader } from "@/components/ui";
import { checklistOf, type ChecklistItem } from "@/lib/checklists";
import { isAdmin } from "@/lib/auth";
import { ChecklistEditor } from "./edit";
import { date, time, todayISO } from "@/lib/format";
import { toggleItem } from "./actions";

export const dynamic = "force-dynamic";

export default async function Kontrol() {
  const supabase = await createClient();
  const today = todayISO();
  const [{ data: runs }, { data: cfg }, admin] = await Promise.all([supabase.from("checklist_runs").select("kind, items").eq("run_date", today), supabase.from("settings").select("value").eq("key", "checklists").maybeSingle(), isAdmin()]);
  const def = checklistOf(cfg?.value);
  const lists = (["opening", "closing"] as const).map((kind) => {
    const saved = runs?.find((r) => r.kind === kind)?.items as ChecklistItem[] | undefined;
    return { kind, items: saved ?? def[kind].map((label) => ({ label, done: false })) };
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
                        {it.done && <span className="text-[12px] text-subtle">{it.by} · {time(it.at)}</span>}</span>
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      {admin && (
        <details className="group rounded-2xl border border-line bg-white shadow-card">
          <summary className="cursor-pointer list-none px-5 py-3.5 text-[14px] font-semibold text-brand">Maddeleri düzenle <span className="text-muted group-open:hidden">›</span></summary>
          <div className="border-t border-soft p-5"><ChecklistEditor opening={def.opening} closing={def.closing} /></div>
        </details>
      )}
    </>
  );
}
