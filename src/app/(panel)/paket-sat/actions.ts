"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { rpcError } from "@/lib/ops";

export async function sellPackage(_: unknown, f: FormData) {
  const supabase = await createClient();
  const member_id = String(f.get("member_id") || "");
  const code = String(f.get("discount") || "");
  if (code) {
    const [{ data: me }, { data: pr }] = await Promise.all([supabase.rpc("is_admin"), supabase.from("settings").select("value").eq("key", "staff_permissions").maybeSingle()]);
    if (!me && !(pr?.value as Record<string, boolean> | null)?.discounts) return { error: "İndirim uygulama yetkiniz yok." };
  }
  const { data, error } = await supabase.rpc("sell_package", {
    p_member: member_id || null,
    p_package: String(f.get("package_id") || "") || null,
    p_starts: String(f.get("starts_on") || ""),
    p_payment: String(f.get("payment") || "card"),
    p_installments: Math.max(1, Number(f.get("installments") || 1)),
    p_pos: String(f.get("pos") || "") || null,
    p_discount_code: code || null,
    p_custom_pct: code === "ozel" ? Number(f.get("custom_pct") || 0) : null,
    p_discount_reason: String(f.get("discount_reason") || "") || null,
    p_referrer: String(f.get("referrer") || "") || null,
    p_first_paid: f.get("first_paid") === "on",
    p_override_cap: f.get("override_cap") === "on",
    p_note: String(f.get("note") || "") || null,
  });
  if (error) return { error: rpcError(error.message) };
  revalidatePath("/");
  revalidatePath("/satislar");
  revalidatePath("/tahsilatlar");
  revalidatePath(`/uyeler/${member_id}`);
  if (f.get("stay") === "1") return { ok: true as const, id: (data as { id: string }).id, member_id };
  redirect(`/uyeler/${member_id}?satis=${(data as { id: string }).id}`);
}
