"use client";
import { useActionState, useState } from "react";
import { Ban } from "lucide-react";
import { voidSale } from "@/app/(panel)/adisyon/actions";

export function VoidForm({ id, label }: { id: string; label: string }) {
  const [open, setOpen] = useState(false);
  const [s, action, pending] = useActionState(voidSale, null);
  if (s?.ok) return <span className="text-[12.5px] font-semibold text-muted">İptal edildi</span>;
  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-semibold text-bad hover:bg-bad-tint" aria-label={`${label} iptal et`}>
      <Ban size={14} aria-hidden="true" />İptal
    </button>
  );
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`r-${id}`}>İptal nedeni</label>
      <input id={`r-${id}`} name="reason" required autoFocus placeholder="İptal nedeni" className="h-8 w-40 rounded-lg border border-line px-2.5 text-[13px] outline-none focus:border-brand" />
      <button disabled={pending} className="h-8 rounded-lg bg-bad px-3 text-[12.5px] font-semibold text-white disabled:opacity-50">Onayla</button>
      <button type="button" onClick={() => setOpen(false)} className="h-8 rounded-lg px-2 text-[12.5px] font-semibold text-muted hover:bg-soft">Vazgeç</button>
      {s?.error && <span role="alert" className="basis-full text-[12.5px] font-medium text-bad">{s.error}</span>}
    </form>
  );
}
