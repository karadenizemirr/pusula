"use client";
import { useActionState } from "react";
import { Alert, Button, Field, inputCls } from "@/components/ui";
import { saveChecklists } from "./actions";

export function ChecklistEditor({ opening, closing }: { opening: string[]; closing: string[] }) {
  const [s, action, pending] = useActionState(saveChecklists, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Açılış maddeleri" hint="Her satır bir madde"><textarea name="opening" rows={9} defaultValue={opening.join("\n")} className={inputCls + " py-2 leading-relaxed"} /></Field>
        <Field label="Kapanış maddeleri" hint="Her satır bir madde"><textarea name="closing" rows={9} defaultValue={closing.join("\n")} className={inputCls + " py-2 leading-relaxed"} /></Field>
      </div>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      <div><Button variant="primary" disabled={pending}>Listeleri kaydet</Button></div>
    </form>
  );
}
