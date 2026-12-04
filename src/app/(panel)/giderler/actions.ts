"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { todayISO } from "@/lib/format";

const num = (v: FormDataEntryValue | null) => Number(String(v ?? "").replace(/\./g, "").replace(",", "."));

export async function addExpense(_: unknown, f: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const amount = num(f.get("amount"));
  const description = String(f.get("description") || "").trim();
  if (!(amount > 0) || !description) return { error: "Tutar ve açıklama gerekli." };
  const id = String(f.get("id") || "");
  const row = {
    category: String(f.get("category")), description, amount, paid_on: String(f.get("paid_on") || todayISO()),
    method: String(f.get("method") || "transfer"), supplier_id: String(f.get("supplier_id") || "") || null,
    document_no: String(f.get("document_no") || "") || null, recurring: f.get("recurring") === "on",
  };
  const { error, data } = id ? await supabase.from("expenses").update(row).eq("id", id).select("id") : await supabase.from("expenses").insert({ ...row, created_by: user?.id }).select("id");
  if (error || !data?.length) return { error: id ? "Kaydedilemedi. Gider düzenlemeyi yalnızca yönetici yapabilir." : "Kaydedilemedi. Gider eklemeye yetkiniz olmayabilir." };
  revalidatePath("/giderler"); revalidatePath("/kar-zarar");
  return { ok: id ? "Gider güncellendi." : "Gider kaydedildi." };
}

export async function deleteExpense(f: FormData) {
  const supabase = await createClient();
  await supabase.from("expenses").delete().eq("id", String(f.get("id")));
  revalidatePath("/giderler"); revalidatePath("/kar-zarar");
}

/** Geçen ayın tekrarlayan giderlerini bu aya kopyalar (aynı açıklama bu ay yoksa) */
export async function copyRecurring(f: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const month = String(f.get("month")); // YYYY-MM
  const [y, m] = month.split("-").map(Number);
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const end = (ym: string) => { const [a, b] = ym.split("-").map(Number); return b === 12 ? `${a + 1}-01-01` : `${a}-${String(b + 1).padStart(2, "0")}-01`; };
  const [{ data: last }, { data: cur }] = await Promise.all([
    supabase.from("expenses").select("*").eq("recurring", true).gte("paid_on", `${prev}-01`).lt("paid_on", end(prev)),
    supabase.from("expenses").select("description").gte("paid_on", `${month}-01`).lt("paid_on", end(month)),
  ]);
  const have = new Set((cur ?? []).map((e) => e.description));
  const rows = (last ?? []).filter((e) => !have.has(e.description)).map((e) => ({
    category: e.category, description: e.description, amount: e.amount, paid_on: `${month}-${e.paid_on.slice(8, 10)}`,
    method: e.method, supplier_id: e.supplier_id, recurring: true, created_by: user?.id,
  }));
  if (rows.length) await supabase.from("expenses").insert(rows);
  revalidatePath("/giderler"); revalidatePath("/kar-zarar");
}

export async function addSupplier(_: unknown, f: FormData) {
  const supabase = await createClient();
  const name = String(f.get("name") || "").trim();
  if (name.length < 2) return { error: "Tedarikçi adı gerekli." };
  const id = String(f.get("id") || "");
  const row = { name, category: String(f.get("category") || "") || null, phone: String(f.get("phone") || "").replace(/\D/g, "") || null, note: String(f.get("note") || "") || null };
  const { error } = id ? await supabase.from("suppliers").update(row).eq("id", id) : await supabase.from("suppliers").insert(row);
  if (error) return { error: "Kaydedilemedi. Yetkiniz olmayabilir." };
  revalidatePath("/giderler"); revalidatePath("/stok");
  return { ok: id ? "Kaydedildi." : "Tedarikçi eklendi." };
}

/** Tedarikçi listeden kaldırılır; geçmiş gider ve stok kayıtlarında adı korunur. */
export async function removeSupplier(f: FormData) {
  const supabase = await createClient();
  await supabase.from("suppliers").update({ active: false }).eq("id", String(f.get("id")));
  revalidatePath("/giderler"); revalidatePath("/stok");
}
