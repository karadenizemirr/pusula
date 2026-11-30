import { createClient } from "@/lib/supabase/server";
import { addDays, todayISO } from "@/lib/format";
import { dayStart } from "@/lib/ops";

export type Leader = { rank: number; member_id: string; display_name: string; exam: string | null; minutes: number; visits: number };
export const PERIODS = [{ k: "bugun", l: "Bugün" }, { k: "hafta", l: "Bu hafta" }, { k: "ay", l: "Bu ay" }];
export function periodFrom(k: string) {
  const t = todayISO();
  if (k === "bugun") return dayStart(t);
  if (k === "ay") return dayStart(`${t.slice(0, 7)}-01`);
  const wd = (new Date(t + "T12:00:00Z").getUTCDay() + 6) % 7; return dayStart(addDays(t, -wd));
}
export async function leaders(k: string, limit = 20) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("leaderboard", { p_from: periodFrom(k), p_to: new Date().toISOString(), p_limit: limit });
  return (data ?? []) as Leader[];
}
export const hm = (m: number) => `${Math.floor(m / 60)} sa ${String(Math.round(m % 60)).padStart(2, "0")} dk`;
