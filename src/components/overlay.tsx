"use client";
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, X } from "lucide-react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* Açık katman sayısı: kaydırmayı yalnızca ilk açılan kilitler, sonuncu kapanınca açar */
let locks = 0;
function useScrollLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    if (locks++ === 0) document.documentElement.style.overflow = "hidden";
    return () => { if (--locks === 0) document.documentElement.style.overflow = ""; };
  }, [on]);
}

function useEsc(on: boolean, fn: () => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); ref.current(); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [on]);
}

/** Açılınca ilk yazılabilir alana odaklanır; kapanınca odağı açan düğmeye geri verir */
function useFocus(on: boolean, box: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!on) return;
    const prev = document.activeElement as HTMLElement | null;
    const t = setTimeout(() => {
      const el = box.current?.querySelector<HTMLElement>("[data-autofocus]") ?? box.current?.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]), select, textarea, button:not([data-close])");
      (el ?? box.current)?.focus();
    }, 40);
    return () => { clearTimeout(t); prev?.focus?.(); };
  }, [on, box]);
}

function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}

const sizes = { sm: "sm:max-w-[440px]", md: "sm:max-w-[600px]", lg: "sm:max-w-[820px]", xl: "sm:max-w-[1080px]" };

/** Masaüstünde ortada pencere, telefonda alttan açılan sayfa */
export function Modal({ open, onClose, title, sub, size = "md", footer, children, icon }: {
  open: boolean; onClose: () => void; title: React.ReactNode; sub?: React.ReactNode; size?: keyof typeof sizes;
  footer?: React.ReactNode; children: React.ReactNode; icon?: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useScrollLock(open);
  useEsc(open, onClose);
  useFocus(open, box);
  if (!open) return null;
  return (
    <Portal>
      <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
        <button aria-label="Kapat" tabIndex={-1} onClick={onClose} className="pop-fade absolute inset-0 cursor-default bg-night/45 backdrop-blur-[3px]" />
        <div ref={box} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} style={{ outline: "none" }}
          className={cx("pop-in relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[22px] bg-white shadow-[0_24px_64px_-12px_rgba(13,15,26,.35)] outline-none sm:max-h-[88dvh] sm:rounded-[22px]", sizes[size])}>
          <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line sm:hidden" aria-hidden="true" />
          <header className="flex shrink-0 items-start gap-3 border-b border-soft px-5 pb-4 pt-3 sm:px-6 sm:pt-5">
            {icon && <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">{icon}</span>}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h2 id={id} className="text-[18px] font-semibold tracking-tight">{title}</h2>
              {sub && <div className="text-[13.5px] text-muted">{sub}</div>}
            </div>
            <button data-close onClick={onClose} aria-label="Kapat" className="-mr-2 flex size-10 shrink-0 items-center justify-center rounded-xl text-subtle hover:bg-soft hover:text-ink"><X size={20} /></button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
          {footer && <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-soft bg-[#FAFAF8] px-5 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))] sm:px-6">{footer}</footer>}
        </div>
      </div>
    </Portal>
  );
}

/** Sağdan açılan çekmece: listeden çıkmadan ayrıntı görmek için */
export function Drawer({ open, onClose, title, actions, children, width = 520 }: {
  open: boolean; onClose: () => void; title: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; width?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useScrollLock(open);
  useEsc(open, onClose);
  useFocus(open, box);
  if (!open) return null;
  return (
    <Portal>
      <div className="fixed inset-0 z-[55]">
        <button aria-label="Kapat" tabIndex={-1} onClick={onClose} className="pop-fade absolute inset-0 cursor-default bg-night/35 backdrop-blur-[2px]" />
        <aside ref={box} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} style={{ maxWidth: width, outline: "none" }}
          className="drawer-in absolute inset-y-0 right-0 flex w-full flex-col bg-paper shadow-[-24px_0_64px_-16px_rgba(13,15,26,.3)] outline-none">
          <header className="flex shrink-0 items-center gap-2 border-b border-line bg-white px-5 py-3.5">
            <h2 id={id} className="min-w-0 flex-1 truncate text-[16px] font-semibold">{title}</h2>
            {actions}
            <button data-close onClick={onClose} aria-label="Kapat" className="-mr-2 flex size-10 items-center justify-center rounded-xl text-subtle hover:bg-soft hover:text-ink"><X size={20} /></button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 pb-[max(20px,env(safe-area-inset-bottom))]">{children}</div>
        </aside>
      </div>
    </Portal>
  );
}

/* ───────── Bildirimler ───────── */
type Toast = { id: number; tone: "ok" | "error"; text: string; action?: { label: string; onClick: () => void } };
const ToastCtx = createContext<(t: Omit<Toast, "id">) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l.slice(-2), { ...t, id }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), t.tone === "error" ? 7000 : 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <Portal>
        <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6">
          {list.map((t) => (
            <div key={t.id} role={t.tone === "error" ? "alert" : "status"} className="pop-in pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl bg-night px-4 py-3 text-[14px] font-medium text-white shadow-pop">
              {t.tone === "ok" ? <CircleCheck size={18} className="shrink-0 text-[#4ADE9B]" aria-hidden="true" /> : <CircleAlert size={18} className="shrink-0 text-[#FF8A7A]" aria-hidden="true" />}
              <span className="flex-1">{t.text}</span>
              {t.action && <button onClick={t.action.onClick} className="shrink-0 rounded-lg px-2 py-1 font-semibold text-accent hover:bg-white/10">{t.action.label}</button>}
            </div>
          ))}
        </div>
      </Portal>
    </ToastCtx.Provider>
  );
}

/* ───────── Seçim kartları: dokunmatikte büyük, klavyede ok tuşlarıyla ───────── */
export function Choice<T extends string>({ value, onChange, items, name, cols = 3 }: {
  value: T; onChange: (v: T) => void; items: { value: T; label: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode }[]; name: string; cols?: 2 | 3 | 4;
}) {
  const grid = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[cols];
  return (
    <div role="radiogroup" className={cx("grid gap-2", grid)}>
      {items.map((i) => {
        const on = i.value === value;
        return (
          <label key={i.value} className={cx("flex min-h-12 cursor-pointer flex-col justify-center gap-0.5 rounded-xl border-2 px-3.5 py-2.5 transition-colors", on ? "border-brand bg-brand-tint/60" : "border-line bg-white hover:border-[#CBD5FF]")}>
            <input type="radio" name={name} value={i.value} checked={on} onChange={() => onChange(i.value)} className="sr-only" />
            <span className={cx("flex items-center gap-2 text-[14px] font-semibold", on && "text-brand-dark")}>{i.icon}{i.label}</span>
            {i.sub && <span className="text-[12.5px] text-subtle">{i.sub}</span>}
          </label>
        );
      })}
    </div>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-line bg-white px-1 font-sans text-[11px] font-semibold text-subtle shadow-[0_1px_0_var(--color-line)]">{children}</kbd>;
}

/** Açma-kapama anahtarı; formla birlikte "on" gönderir */
export function Switch({ name, checked, onChange, defaultChecked, label, sub }: {
  name?: string; checked?: boolean; onChange?: (v: boolean) => void; defaultChecked?: boolean; label: React.ReactNode; sub?: React.ReactNode;
}) {
  const [inner, setInner] = useState(defaultChecked ?? false);
  const on = checked ?? inner;
  const flip = () => { const v = !on; if (checked === undefined) setInner(v); onChange?.(v); };
  return (
    <div className="flex items-start justify-between gap-4 py-1">
      <span className="flex flex-col gap-0.5"><span className="text-[14px] font-semibold">{label}</span>{sub && <span className="text-[12.5px] text-subtle">{sub}</span>}</span>
      {name && on && <input type="hidden" name={name} value="on" />}
      <button type="button" role="switch" aria-checked={on} onClick={flip}
        className={cx("relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-brand" : "bg-[#D9D7D0]")}>
        <span className={cx("absolute left-0 top-0.5 size-6 rounded-full bg-white shadow transition-transform", on ? "translate-x-[22px]" : "translate-x-0.5")} />
        <span className="sr-only">{typeof label === "string" ? label : ""}</span>
      </button>
    </div>
  );
}

/** Sayı girişi: eksi-artı düğmeleriyle, dokunmatikte rahat */
export function Stepper({ name, value, onChange, min = 0, max = 999, suffix }: { name: string; value: number; onChange: (v: number) => void; min?: number; max?: number; suffix?: string }) {
  const set = (v: number) => onChange(Math.max(min, Math.min(max, v)));
  const b = "flex size-10 items-center justify-center rounded-lg text-[18px] font-semibold text-muted hover:bg-soft disabled:opacity-30";
  return (
    <div className="flex h-11 items-center rounded-xl border border-line bg-white px-0.5">
      <button type="button" className={b} onClick={() => set(value - 1)} disabled={value <= min} aria-label="Azalt">−</button>
      <input name={name} inputMode="numeric" value={value} onChange={(e) => set(Number(e.target.value.replace(/\D/g, "") || 0))} className="tnum w-full min-w-0 bg-transparent text-center text-[15px] font-semibold outline-none" />
      {suffix && <span className="pr-1 text-[13px] text-subtle">{suffix}</span>}
      <button type="button" className={b} onClick={() => set(value + 1)} disabled={value >= max} aria-label="Artır">+</button>
    </div>
  );
}
