import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const cell = (v: unknown) => { const s = v == null ? "" : String(v); const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; };

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Yetkisiz", { status: 401 });
  const durum = req.nextUrl.searchParams.get("durum") ?? "";
  let q = supabase.from("member_overview").select("member_no, full_name, phone, guardian_phone, exam, birth_year, package_name, ends_on, days_left, display_status, last_visit_at, created_at, source").order("member_no").limit(10000);
  if (durum) q = q.eq("display_status", durum);
  const { data } = await q;
  const rows = [["Üye no", "Ad soyad", "Telefon", "Veli telefonu", "Sınav", "Doğum yılı", "Paket", "Bitiş", "Kalan gün", "Durum", "Son giriş", "Kayıt", "Kaynak"],
    ...(data ?? []).map((m) => [m.member_no, m.full_name, m.phone, m.guardian_phone, m.exam, m.birth_year, m.package_name, m.ends_on, m.days_left, m.display_status, m.last_visit_at?.slice(0, 16).replace("T", " "), m.created_at?.slice(0, 10), m.source])];
  const csv = "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pusula-uyeler.csv"` } });
}
