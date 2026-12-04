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

export type Inside = { id: string; checked_in_at: string; hall: string; member: { id: string; full_name: string; member_no: number } | null; ticket: string | null; pkg: string | null };

/** Şu an içeride olanlar: kasada tek dokunuşla çıkış için */
export async function insideNow(): Promise<Inside[]> {
  if (process.env.PANEL_PREVIEW === "1" && process.env.NODE_ENV !== "production") {
    const t = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
    return [
      { id: "v1", checked_in_at: t(3.2), hall: "odak", member: { id: "m1", full_name: "Elif Yıldız", member_no: 1042 }, ticket: null, pkg: "Aylık" },
      { id: "v2", checked_in_at: t(2.1), hall: "odak", member: { id: "m3", full_name: "Zeynep Arslan", member_no: 1007 }, ticket: null, pkg: "Yıllık" },
      { id: "v3", checked_in_at: t(1.4), hall: "meydan", member: null, ticket: "T-8842", pkg: "Tek giriş" },
      { id: "v4", checked_in_at: t(0.5), hall: "odak", member: { id: "m2", full_name: "Emre Kaya", member_no: 1043 }, ticket: null, pkg: "Aylık" },
    ];
  }
  const supabase = await createClient();
  const { data } = await supabase.from("visits")
    .select("id, checked_in_at, hall, members(id, full_name, member_no), memberships(ticket_code, packages(name))")
    .is("checked_out_at", null).order("checked_in_at", { ascending: false }).limit(200);
  type Row = { id: string; checked_in_at: string; hall: string; members: { id: string; full_name: string; member_no: number } | null; memberships: { ticket_code: string | null; packages: { name: string } | null } | null };
  return ((data ?? []) as unknown as Row[]).map((v) => ({ id: v.id, checked_in_at: v.checked_in_at, hall: v.hall, member: v.members, ticket: v.memberships?.ticket_code ?? null, pkg: v.memberships?.packages?.name ?? null }));
}
