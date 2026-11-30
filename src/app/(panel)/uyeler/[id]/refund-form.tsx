"use client";
import { useActionState } from "react";
import { refundMembership } from "../actions";
import { Alert, Button, inputCls } from "@/components/ui";
import { tl } from "@/lib/format";

export function RefundForm({ memberId, ms, quote }: { memberId: string; ms: { id: string; name: string; total: number }; quote: { amount: number; paid: number; rule: string } }) {
  const [s, action, pending] = useActionState(refundMembership, null);
  if (s?.ok) return <Alert tone="ok">{ms.name}: {s.ok}</Alert>;
  return (
    <form action={action} className="flex flex-col gap-3 rounded-xl border border-line p-4">
      <input type="hidden" name="member_id" value={memberId} /><input type="hidden" name="membership_id" value={ms.id} />
      <div className="flex flex-wrap items-baseline justify-between gap-2"><b className="text-[14.5px]">{ms.name} · {tl(ms.total)}</b><span className="text-[12.5px] text-muted">Tahsil edilen {tl(quote.paid)}</span></div>
      <p className="rounded-lg bg-[#FAFAF8] px-3 py-2 text-[12.5px] text-muted">Kural önerisi: <b className="text-ink">{tl(quote.amount)}</b> · {quote.rule}</p>
      <div className="grid gap-2.5 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-[12.5px] font-semibold">Tutar (₺)<input name="amount" defaultValue={quote.amount} inputMode="decimal" className={inputCls} /></label>
        <label className="flex flex-col gap-1 text-[12.5px] font-semibold">Yöntem<select name="method" className={inputCls}><option value="card">Karta iade</option><option value="cash">Nakit</option><option value="transfer">Havale</option></select></label>
        <label className="flex flex-col gap-1 text-[12.5px] font-semibold">Neden<input name="reason" required className={inputCls} placeholder="Örn. taşınma" /></label>
      </div>
      {s?.error && <Alert tone="error">{s.error}</Alert>}
      <div><Button variant="danger" disabled={pending}>İadeyi kaydet</Button></div>
    </form>
  );
}
