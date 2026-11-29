import { createClient } from "@/lib/supabase/server";

export async function getOccupancy() {
  const supabase = await createClient();
  const [{ data: occ }, { data: cap }] = await Promise.all([
    supabase.from("occupancy_now").select("hall, inside"),
    supabase.from("settings").select("value").eq("key", "capacity").maybeSingle(),
  ]);
  const capacity = (cap?.value as { odak: number; meydan: number }) ?? { odak: 48, meydan: 24 };
  const odak = occ?.find((o) => o.hall === "odak")?.inside ?? 0;
  const meydan = occ?.find((o) => o.hall === "meydan")?.inside ?? 0;
  const total = capacity.odak + capacity.meydan;
  return { odak, meydan, capacity, inside: odak + meydan, total, pct: total ? Math.round(((odak + meydan) / total) * 100) : 0 };
}

export type Visit = { id: string; checked_in_at: string; checked_out_at: string | null; hall: string; members: { full_name: string } | null; memberships: { pos_receipt_no: string | null; packages: { name: string } | null } | null };

export async function recentVisits(limit = 8) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("visits")
    .select("id, checked_in_at, checked_out_at, hall, members(full_name), memberships(pos_receipt_no, packages(name))")
    .order("checked_in_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as Visit[];
}
