"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { rpcError } from "@/lib/ops";

export async function payInstallment(_: unknown, f: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("pay_installment", { p_id: String(f.get("id")), p_method: String(f.get("method") || "transfer"), p_note: String(f.get("note") || "") || null });
  if (error) return { error: rpcError(error.message) };
  revalidatePath("/tahsilatlar"); revalidatePath("/gun-sonu"); revalidatePath("/uyeler", "layout");
  return { ok: "Tahsil edildi." };
}
