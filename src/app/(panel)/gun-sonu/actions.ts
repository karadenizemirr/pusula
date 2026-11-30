"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { rpcError } from "@/lib/ops";

export async function openShift(_: unknown, f: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("open_shift", { p_cash: Number(String(f.get("cash") || "0").replace(",", ".")) });
  if (error) return { error: rpcError(error.message) };
  revalidatePath("/gun-sonu"); revalidatePath("/");
  return { ok: "Kasa açıldı." };
}

export async function closeShift(_: unknown, f: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("close_shift", { p_counted: Number(String(f.get("counted") || "0").replace(",", ".")), p_note: String(f.get("note") || "") || null });
  if (error) return { error: rpcError(error.message) };
  revalidatePath("/gun-sonu"); revalidatePath("/");
  const d = data as { diff: number };
  return { ok: d.diff === 0 ? "Kasa kapandı, sayım tuttu." : `Kasa kapandı. Fark: ${d.diff > 0 ? "+" : ""}${d.diff} ₺` };
}
