"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { checklistOf, type ChecklistItem } from "@/lib/checklists";
import { currentStaff, isAdmin } from "@/lib/auth";

export async function toggleItem(formData: FormData) {
  const supabase = await createClient();
  const kind = String(formData.get("kind")) as "opening" | "closing";
  const run_date = String(formData.get("date"));
  const idx = Number(formData.get("idx"));
  const staff = await currentStaff();
  const { data: run } = await supabase.from("checklist_runs").select("id, items").eq("kind", kind).eq("run_date", run_date).maybeSingle();
  const { data: cfg } = await supabase.from("settings").select("value").eq("key", "checklists").maybeSingle();
  const items: ChecklistItem[] = (run?.items as ChecklistItem[]) ?? checklistOf(cfg?.value)[kind].map((label) => ({ label, done: false }));
  const it = items[idx];
  if (!it) return;
  items[idx] = it.done ? { label: it.label, done: false } : { ...it, done: true, by: staff?.full_name, at: new Date().toISOString() };
  if (run) await supabase.from("checklist_runs").update({ items }).eq("id", run.id);
  else await supabase.from("checklist_runs").insert({ kind, run_date, items });
  revalidatePath("/kontrol");
  revalidatePath("/");
}

/** Yönetici: açılış/kapanış maddelerini düzenler (her satır bir madde). Bugün başlamış liste değişmez, yarından itibaren geçerli. */
export async function saveChecklists(_: unknown, f: FormData) {
  if (!(await isAdmin())) return { error: "Yalnızca yönetici düzenleyebilir." };
  const lines = (k: string) => String(f.get(k) ?? "").split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 40);
  const value = { opening: lines("opening"), closing: lines("closing") };
  if (!value.opening.length || !value.closing.length) return { error: "Her listede en az bir madde olmalı." };
  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert({ key: "checklists", value, updated_at: new Date().toISOString() });
  if (error) return { error: "Kaydedilemedi." };
  revalidatePath("/kontrol");
  return { ok: "Kaydedildi. Bugün işaretlenmeye başlanmış liste aynen kalır; yeni maddeler henüz başlanmamış listelerde ve yarından itibaren görünür." };
}
