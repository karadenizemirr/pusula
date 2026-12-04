"use client";
import { Trash2 } from "lucide-react";

/** Silme gibi geri alınamaz işlemler için onay isteyen gönder düğmesi. */
export function ConfirmButton({ message, children = "Sil", formAction, className = "", small }: { message: string; children?: React.ReactNode; formAction?: (f: FormData) => void | Promise<void>; className?: string; small?: boolean }) {
  return (
    <button
      formAction={formAction}
      onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#F3C7C0] bg-white font-semibold text-bad transition-colors hover:bg-bad-tint ${small ? "min-h-9 px-3 text-[13px]" : "min-h-10 px-4 text-[14px]"} ${className}`}
    >
      <Trash2 size={small ? 14 : 16} aria-hidden="true" />{children}
    </button>
  );
}
