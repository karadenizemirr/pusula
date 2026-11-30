"use client";
import { useActionState, useState } from "react";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import { closeShift, openShift } from "./actions";
import { tl } from "@/lib/format";

export function OpenShiftForm() {
  const [s, action, pending] = useActionState(openShift, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <Field label="Açılış nakdi (₺)" hint="Kasadaki bozuk para / devir"><input name="cash" inputMode="decimal" defaultValue="0" className={inputCls + " w-44"} /></Field>
      <Button variant="primary" disabled={pending}>Kasayı aç</Button>
      {s?.error && <div className="basis-full"><Alert tone="error">{s.error}</Alert></div>}
    </form>
  );
}

export function CloseShiftForm({ expected }: { expected: number }) {
  const [s, action, pending] = useActionState(closeShift, null);
  const [counted, setCounted] = useState("");
  const diff = counted === "" ? null : Number(counted.replace(",", ".")) - expected;
  if (s?.ok) return <Alert tone="ok">{s.ok}</Alert>;
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Sayılan nakit (₺)"><input name="counted" inputMode="decimal" required value={counted} onChange={(e) => setCounted(e.target.value)} className={inputCls} /></Field>
        <Field label="Not"><input name="note" className={inputCls} placeholder="Fark varsa açıklayın" /></Field>
      </div>
      {diff != null && !Number.isNaN(diff) && (
        <div className={`tnum flex justify-between rounded-xl px-3.5 py-2.5 text-[14px] font-semibold ${diff === 0 ? "bg-ok-tint text-ok" : "bg-warn-tint text-warn"}`}>
          <span>{diff === 0 ? "Sayım tutuyor" : diff > 0 ? "Kasa fazlası" : "Kasa açığı"}</span><span>{diff > 0 ? "+" : ""}{tl(diff)}</span>
        </div>
      )}
      {s?.error && <Alert tone="error">{s.error}</Alert>}
      <div><Button variant="dark" disabled={pending}>Gün sonunu al ve kasayı kapat</Button></div>
    </form>
  );
}
