"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/format";

export async function sellPackage(_: unknown, formData: FormData) {
  const supabase = await createClient();
  const member_id = String(formData.get("member_id") || "");
  const package_id = String(formData.get("package_id") || "");
  const starts_on = String(formData.get("starts_on") || "");
  const discount = Number(formData.get("discount") || 0);
  const payment = String(formData.get("payment") || "card");
  const installments = Math.max(1, Number(formData.get("installments") || 1));
  const pos = String(formData.get("pos") || "").trim();
  if (!member_id) return { error: "Üye seçin." };
  if (!package_id) return { error: "Paket seçin." };
  if (payment !== "transfer" && !pos) return { error: "POS fiş numarasını girin." };

  const { data: pkg } = await supabase.from("packages").select("*").eq("id", package_id).single();
  if (!pkg) return { error: "Paket bulunamadı." };
  if (discount > 0 && !pkg.discountable) return { error: `${pkg.name} paketine indirim uygulanmaz.` };
  if (discount > 20) return { error: "İndirim en fazla %20 olabilir." };
  if (installments > pkg.max_installments) return { error: `Bu paket en fazla ${pkg.max_installments} taksit.` };

  const total = Math.round(Number(pkg.price) * (1 - discount / 100));
  const ends_on = addDays(starts_on, (pkg.duration_days ?? 1) - 1);
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("memberships").insert({
    member_id, package_id, list_price: pkg.price, discount_pct: discount, discount_reason: String(formData.get("discount_reason") || "") || null,
    total, payment, installments, pos_receipt_no: pos || null, starts_on, ends_on, freeze_days_left: pkg.freeze_days, sold_by: user?.id,
  });
  if (error) return { error: error.message };
  await supabase.from("members").update({ is_candidate: false }).eq("id", member_id);
  revalidatePath("/");
  revalidatePath(`/uyeler/${member_id}`);
  redirect(`/uyeler/${member_id}`);
}
