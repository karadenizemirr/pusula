"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
export function track(kind: "view" | "lead" | "whatsapp" | "share" | "like", path?: string) {
  try {
    const body = JSON.stringify({ kind, path: path ?? location.pathname, ref: document.referrer && !document.referrer.includes(location.host) ? new URL(document.referrer).host : "" });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/t", new Blob([body], { type: "application/json" }));
    else fetch("/api/t", { method: "POST", body, keepalive: true });
  } catch {}
}
export function Track() {
  const path = usePathname();
  useEffect(() => { track("view", path); }, [path]);
  return null;
}
