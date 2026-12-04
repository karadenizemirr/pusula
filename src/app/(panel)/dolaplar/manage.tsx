"use client";
import { useActionState } from "react";
import { Alert, Button, Card, CardTitle, Field, inputCls } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { addLockers, deleteLocker } from "./actions";

export function LockerManage({ free }: { free: string[] }) {
  const [s, action, pending] = useActionState(addLockers, null);
  return (
    <Card>
      <CardTitle sub="Yeni dolap ekleyin ya da boş dolabı listeden kaldırın">Dolapları yönet</CardTitle>
      <form action={action} className="flex flex-wrap items-end gap-3">
        <Field label="Önek"><input name="prefix" defaultValue="D" className={inputCls + " w-20"} /></Field>
        <Field label="İlk no"><input name="from" required inputMode="numeric" className={inputCls + " w-24"} /></Field>
        <Field label="Son no"><input name="to" inputMode="numeric" className={inputCls + " w-24"} placeholder="tek dolap" /></Field>
        <Button variant="primary" disabled={pending}>Ekle</Button>
      </form>
      {s?.error && <Alert tone="error">{s.error}</Alert>}{s?.ok && <Alert tone="ok">{s.ok}</Alert>}
      {free.length > 0 && (
        <form action={deleteLocker} className="flex flex-wrap items-end gap-3 border-t border-soft pt-4">
          <Field label="Boş dolabı kaldır"><select name="code" className={inputCls + " w-36"}>{free.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <ConfirmButton message="Seçili dolap listeden kaldırılsın mı?">Kaldır</ConfirmButton>
        </form>
      )}
    </Card>
  );
}
