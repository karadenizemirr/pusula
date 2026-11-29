"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { CHECKLISTS, type ChecklistItem } from "@/lib/checklists";
import { currentStaff } from "@/lib/auth";

export async function toggleItem(formData: FormData) {
  const supabase = await createClient();
  const kind = String(formData.get("kind")) as "opening" | "closing";
  const run_date = String(formData.get("date"));
  const idx = Number(formData.get("idx"));
  const staff = await currentStaff();
  const { data: run } = await supabase.from("checklist_runs").select("id, items").eq("kind", kind).eq("run_date", run_date).maybeSingle();
  const items: ChecklistItem[] = (run?.items as ChecklistItem[]) ?? CHECKLISTS[kind].map((label) => ({ label, done: false }));
  const it = items[idx];
  if (!it) return;
  items[idx] = it.done ? { label: it.label, done: false } : { ...it, done: true, by: staff?.full_name, at: new Date().toISOString() };
  if (run) await supabase.from("checklist_runs").update({ items }).eq("id", run.id);
  else await supabase.from("checklist_runs").insert({ kind, run_date, items });
  revalidatePath("/kontrol");
  revalidatePath("/");
}
