"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function logMessage(input: { member_id?: string | null; lead_id?: string | null; segment: string; body: string }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { error } = await supabase.from("message_log").insert({ member_id: input.member_id ?? null, lead_id: input.lead_id ?? null, segment: input.segment, body: input.body, sent_by: user?.id });
  if (input.lead_id) await supabase.from("leads").update({ status: "contacted", contacted_at: new Date().toISOString() }).eq("id", input.lead_id).eq("status", "new");
  return { ok: !error, error: error ? "Mesaj gönderme yetkiniz yok." : undefined };
}

export async function saveTemplate(id: string, body: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("message_templates").update({ body }).eq("id", id);
  revalidatePath("/mesajlar");
  return { ok: !error };
}

export async function createTemplate(name: string, segment: string, body: string) {
  const supabase = await createClient();
  if (name.trim().length < 2 || !body.trim()) return { ok: false };
  const { data, error } = await supabase.from("message_templates").insert({ name: name.trim().slice(0, 60), segment, body, sort: 99 }).select("id").single();
  revalidatePath("/mesajlar");
  return { ok: !error, id: data?.id as string | undefined };
}
export async function deleteTemplate(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("message_templates").delete().eq("id", id);
  revalidatePath("/mesajlar");
  return { ok: !error };
}
