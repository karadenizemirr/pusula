import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loadJournal, rangeOf } from "@/lib/journal";
import { payLabel } from "@/lib/format";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const fmt = (d: string | null) => (d ? new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "short", timeStyle: "short" }).format(new Date(d)) : "");
const num = (n: number | null | undefined) => (n == null ? "" : String(Number(n)).replace(".", ","));

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Yetkisiz", { status: 401 });
  const tur = req.nextUrl.searchParams.get("tur") ?? "paket";
  const r = rangeOf(req.nextUrl.searchParams.get("aralik") ?? undefined);
  const j = await loadJournal(r.from);
  let rows: unknown[][];
  if (tur === "adisyon") {
    rows = [["Adisyon no", "Tarih", "İçerik", "Üye", "Ödeme", "POS fiş", "Tutar", "Durum", "İptal nedeni", "Kesen"],
      ...j.ad.map((s) => [s.receipt_no, fmt(s.created_at), s.sale_items.map((i) => `${i.name} x${Number(i.qty)}`).join(" | "), s.members?.full_name, payLabel[s.payment], s.pos_receipt_no, num(s.total), s.status === "voided" ? "İptal" : "Tamam", s.void_reason, s.seller?.full_name])];
  } else if (tur === "iade") {
    rows = [["İade tarihi", "Üye", "Üye no", "Paket", "Satış tutarı", "İade tutarı", "Yöntem", "Neden", "Yapan"],
      ...j.refunds.map((s) => [fmt(s.refunded_at), s.members?.full_name, s.members?.member_no, s.packages?.name, num(s.total), num(s.refund_amount), payLabel[s.refund_method ?? ""], s.refund_reason, s.seller?.full_name])];
  } else {
    rows = [["Tarih", "Üye", "Üye no", "Paket", "Başlangıç", "Bitiş", "Liste fiyatı", "İndirim %", "İndirim", "Tutar", "Ödeme", "Taksit", "POS fiş", "Durum", "Satan"],
      ...j.pkg.map((s) => [fmt(s.created_at), s.members?.full_name ?? "Tek giriş", s.members?.member_no, s.packages?.name, s.starts_on, s.ends_on, num(s.list_price), num(s.discount_pct), s.discount_code, num(s.total), payLabel[s.payment], s.installments, s.pos_receipt_no, s.status, s.seller?.full_name])];
  }
  const csv = "﻿" + rows.map((row) => row.map(cell).join(";")).join("\r\n");
  return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pusula-${tur}-${r.fromDay}_${r.today}.csv"` } });
}
