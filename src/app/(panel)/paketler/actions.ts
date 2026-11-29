"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updatePackage(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("packages").update({
    price: Number(formData.get("price")),
    on_sale: formData.get("on_sale") === "on",
  }).eq("id", String(formData.get("id")));
  revalidatePath("/paketler");
}
