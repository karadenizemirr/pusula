import { createClient } from "@/lib/supabase/server";

export async function currentStaff() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("staff").select("id, full_name, role").eq("id", user.id).maybeSingle();
  return data;
}

export async function isAdmin() {
  const s = await currentStaff();
  return s?.role === "admin";
}
