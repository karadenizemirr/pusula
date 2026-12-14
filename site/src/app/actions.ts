"use server";
import { revalidateTag } from "next/cache";
import { rpc } from "@/lib/data";

export type FormState = { ok?: boolean; error?: string; duplicate?: boolean } | null;

export async function submitLead(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: true }; // bal küpü: botlar bu gizli alanı doldurur
  const age = Date.now() - Number(f.get("t") || 0);
  if (age < 2500) return { error: "Lütfen formu kontrol edip tekrar gönder." };
  try {
    const r = await rpc<{ ok: boolean; duplicate?: boolean }>("submit_lead", {
      p_name: String(f.get("name") ?? ""), p_phone: String(f.get("phone") ?? ""), p_exam: String(f.get("exam") ?? "") || null,
      p_interest: String(f.get("interest") ?? "") || null, p_guardian: String(f.get("guardian") ?? "") || null, p_source: "web", p_kvkk: f.get("kvkk") === "on",
    }, false);
    await rpc("web_track", { p_kind: "lead", p_path: "/#onkayit", p_ref: null }, false).catch(() => null);
    return { ok: true, duplicate: r.duplicate };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function registerEvent(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: true };
  try {
    const r = await rpc<{ ok: boolean; duplicate?: boolean }>("web_register_event", {
      p_event: String(f.get("event") ?? ""), p_name: String(f.get("name") ?? ""), p_phone: String(f.get("phone") ?? ""), p_kvkk: f.get("kvkk") === "on",
    }, false);
    revalidateTag("site");
    return { ok: true, duplicate: r.duplicate };
  } catch (e) { return { error: (e as Error).message }; }
}

export type SeatMap = {
  open: boolean; opens_on: string | null; dates: string[]; date: string; first: string; last: string; step: number; grace: number; note: string; now: string;
  seats: { code: string; zone: "odak" | "meydan"; x: number; y: number; w: number; h: number; face: string; tags: string[]; free: boolean; active: boolean }[];
};
export async function loadSeatMap(date: string | null): Promise<SeatMap | { error: string }> {
  try { return await rpc<SeatMap>("site_seat_map", { p_date: date }, false); } catch (e) { return { error: (e as Error).message }; }
}
export type ReserveState = { ok?: boolean; error?: string; code?: string; seat?: string; date?: string; time?: string; until?: string } | null;
export async function reserveSeat(_: ReserveState, f: FormData): Promise<ReserveState> {
  if (f.get("website")) return { error: "Gönderilemedi" };
  try {
    const r = await rpc<ReserveState>("web_reserve", {
      p_seat: String(f.get("seat") ?? ""), p_date: String(f.get("date") ?? ""), p_time: String(f.get("time") ?? ""),
      p_name: String(f.get("name") ?? ""), p_phone: String(f.get("phone") ?? ""), p_kvkk: f.get("kvkk") === "on",
    }, false);
    return { ...r, ok: true };
  } catch (e) { return { error: (e as Error).message }; }
}
export type LookupState = { error?: string; code?: string; seat?: string; date?: string; time?: string; status?: string; name?: string; cancelled?: boolean } | null;
export async function lookupReservation(_: LookupState, f: FormData): Promise<LookupState> {
  const cancel = f.get("intent") === "cancel";
  try {
    const r = await rpc<LookupState>("web_reservation", { p_code: String(f.get("code") ?? ""), p_phone: String(f.get("phone") ?? ""), p_cancel: cancel }, false);
    return { ...r, cancelled: cancel };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function viewPost(slug: string) {
  await rpc("web_post_view", { p_slug: slug }, false).catch(() => null);
}
export async function likePost(slug: string, on: boolean): Promise<number | null> {
  try { return await rpc<number>("web_post_like", { p_slug: slug, p_on: on }, false); } catch { return null; }
}

export type ExamRegState = { ok?: boolean; error?: string; duplicate?: boolean; remaining?: number | null } | null;
export async function registerExam(_: ExamRegState, f: FormData): Promise<ExamRegState> {
  if (f.get("website")) return { ok: true };
  try {
    const r = await rpc<{ ok: boolean; duplicate?: boolean; remaining?: number | null }>("web_register_exam", {
      p_exam: String(f.get("exam") ?? ""), p_name: String(f.get("name") ?? ""), p_phone: String(f.get("phone") ?? ""),
      p_grade: String(f.get("grade") ?? "") || null, p_kvkk: f.get("kvkk") === "on",
    }, false);
    revalidateTag("site");
    return { ok: true, duplicate: r.duplicate, remaining: r.remaining ?? null };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function digitalLead(_: FormState, f: FormData): Promise<FormState> {
  if (f.get("website")) return { ok: true };
  const product = String(f.get("product") ?? "").slice(0, 60);
  const exam = String(f.get("exam") ?? "");
  try {
    const r = await rpc<{ ok: boolean; duplicate?: boolean }>("submit_lead", {
      p_name: String(f.get("name") ?? ""), p_phone: String(f.get("phone") ?? ""), p_exam: exam || null,
      p_interest: `Dijital paket: ${product}`, p_guardian: null, p_source: "web", p_kvkk: f.get("kvkk") === "on",
    }, false);
    await rpc("web_track", { p_kind: "lead", p_path: "/dijital-paketler", p_ref: product }, false).catch(() => null);
    return { ok: true, duplicate: r.duplicate };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function loadRooms(date: string): Promise<import("@/lib/data").SiteRooms | null> {
  const { getRooms } = await import("@/lib/data");
  return getRooms(date);
}

export type RoomState = { ok?: boolean; error?: string; code?: string; room?: string; price?: number; member_price?: boolean } | null;
export async function bookRoomWeb(_: RoomState, f: FormData): Promise<RoomState> {
  if (f.get("website")) return { ok: true };
  try {
    const r = await rpc<{ ok: boolean; code: string; room: string; price: number; member_price: boolean }>("web_book_room", {
      p_room: String(f.get("room") ?? ""), p_date: String(f.get("date") ?? ""), p_hour: Number(f.get("hour")), p_hours: Number(f.get("hours")),
      p_name: String(f.get("name") ?? ""), p_phone: String(f.get("phone") ?? ""), p_guests: Number(f.get("guests") || 1), p_kvkk: f.get("kvkk") === "on",
    }, false);
    return { ok: true, code: r.code, room: r.room, price: Number(r.price), member_price: r.member_price };
  } catch (e) { return { error: (e as Error).message }; }
}

export type RoomLookup = { code: string; room: string; status: string; price: number; date: string; from: string; to: string };
export async function lookupRoom(code: string, phone: string, cancel = false): Promise<RoomLookup | { error: string }> {
  try { return await rpc<RoomLookup>("web_room_booking", { p_code: code, p_phone: phone, p_cancel: cancel }, false); }
  catch (e) { return { error: (e as Error).message }; }
}
