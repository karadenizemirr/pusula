"use client";
import { useActionState } from "react";
import { Check } from "lucide-react";
import { payInstallment } from "@/app/(panel)/tahsilatlar/actions";

export function PayForm({ id }: { id: string }) {
  const [s, action, pending] = useActionState(payInstallment, null);
  if (s?.ok) return <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-ok"><Check size={14} aria-hidden="true" />Tahsil edildi</span>;
  return (
    <form action={action} className="flex flex-wrap items-center justify-end gap-1.5">
      <input type="hidden" name="id" value={id} />
      <select name="method" aria-label="Ödeme yöntemi" defaultValue="transfer" className="h-8 rounded-lg border border-line bg-white px-2 text-[12.5px]">
        <option value="transfer">Havale</option><option value="cash">Nakit</option><option value="card">Kart</option>
      </select>
      <button disabled={pending} className="h-8 rounded-lg bg-brand px-3 text-[12.5px] font-semibold text-white hover:bg-brand-dark disabled:opacity-50">Tahsil et</button>
      {s?.error && <span role="alert" className="basis-full text-right text-[12px] text-bad">{s.error}</span>}
    </form>
  );
}
