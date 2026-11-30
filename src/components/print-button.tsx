"use client";
import { Printer } from "lucide-react";

export function PrintButton({ label = "Yazdır" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-[14px] font-semibold shadow-card hover:bg-soft print:hidden">
      <Printer size={16} aria-hidden="true" />{label}
    </button>
  );
}
