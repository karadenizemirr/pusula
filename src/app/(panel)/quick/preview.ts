/* Yalnızca yerel önizleme (PANEL_PREVIEW=1) için örnek veri; canlıda hiç çağrılmaz */
import type { MemberSummary, SellContext } from "./actions";

const now = Date.now();
const iso = (h: number) => new Date(now - h * 36e5).toISOString();
const day = (d: number) => new Date(now + d * 864e5).toISOString().slice(0, 10);

export function previewMember(id: string): MemberSummary {
  return {
    id, membership_id: "ms1", full_name: "Elif Yıldız", member_no: 1042, phone: "5321234567", exam: "YKS", display_status: "Aktif",
    package_name: "Aylık", ends_on: day(18), days_left: 18, freeze_days_left: 7, last_visit_at: iso(3), created_at: iso(24 * 40), guardian_phone: "5329876543",
    inside: { hall: "odak", since: iso(3) },
    visits: [{ at: iso(3), out: null, hall: "odak" }, { at: iso(27), out: iso(21), hall: "odak" }, { at: iso(51), out: iso(46), hall: "meydan" }, { at: iso(75), out: iso(69), hall: "odak" }],
    week_minutes: 1510, visits30: 19,
    due: { count: 1, sum: 2000, overdue: 0 },
    notes: [{ body: "Annesi akşam 20.00'de alıyor.", kind: "note", at: iso(24 * 5) }],
  };
}

export function previewSell(memberId?: string | null): SellContext {
  return {
    pkgs: [
      { id: "p1", code: "aylik", name: "Aylık", kind: "membership", price: 4000, duration_days: 30, freeze_days: 7, discountable: true, max_installments: 1 },
      { id: "p2", code: "sabah", name: "Sabah üyeliği", kind: "membership", price: 2500, duration_days: 30, freeze_days: 0, discountable: true, max_installments: 1 },
      { id: "p3", code: "yillik", name: "Yıllık", kind: "membership", price: 36000, duration_days: 365, freeze_days: 30, discountable: true, max_installments: 10 },
      { id: "p4", code: "kulup", name: "Sezonluk kulüp", kind: "club", price: 15000, duration_days: null, freeze_days: 0, discountable: false, max_installments: 6 },
    ],
    today: day(0), suggestedStart: day(0),
    discounts: [{ code: "acilis", label: "Açılış", pct: 10, packages: ["aylik", "yillik"] }, { code: "kardes", label: "Kardeş", pct: 10, packages: ["aylik", "yillik"] }],
    referralDays: 7, cap: null, active: 42, hasCurrent: false, admin: true,
    member: memberId ? { id: memberId, full_name: "Elif Yıldız", member_no: 1042, phone: "5321234567", display_status: "Aktif", package_name: "Aylık", days_left: 18, ends_on: day(18) } : null,
  };
}
