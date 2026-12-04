"use client";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "motion/react";
import { CalendarPlus, Check, Heart, Link2, MessageCircle, Share2 } from "lucide-react";
import { likePost, viewPost } from "@/app/actions";
import type { Ev, PostLite } from "@/lib/data";
import { track } from "./track";
import { PostCard } from "./post-card";

/* Okuma ilerleme çubuğu (header'ın hemen altında) */
export function ReadProgress() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 140, damping: 30 });
  return <motion.div aria-hidden="true" style={{ scaleX: x }} className="fixed inset-x-0 top-16 z-40 sm:top-[76px] h-[3px] origin-left bg-accent" />;
}

/* Görüntülenmeyi oturum başına bir kez say */
export function ViewPing({ slug }: { slug: string }) {
  useEffect(() => {
    const k = `pv:${slug}`;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch {}
    viewPost(slug);
  }, [slug]);
  return null;
}

/* "Faydalı oldu" – tarayıcı başına bir beğeni */
export function LikeButton({ slug, initial }: { slug: string; initial: number }) {
  const [n, setN] = useState(initial);
  const [on, setOn] = useState(false);
  useEffect(() => { try { setOn(localStorage.getItem(`like:${slug}`) === "1"); } catch {} }, [slug]);
  const toggle = async () => {
    const next = !on; setOn(next); setN((x) => Math.max(0, x + (next ? 1 : -1)));
    try { localStorage.setItem(`like:${slug}`, next ? "1" : "0"); } catch {}
    if (next) track("like");
    const r = await likePost(slug, next); if (r != null) setN(r);
  };
  return (
    <button onClick={toggle} aria-pressed={on} className={`group inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[15px] font-medium transition-colors ${on ? "border-[#E5341E] bg-[#FDECEA] text-[#C2341F]" : "border-line bg-white hover:border-ink"}`}>
      <motion.span animate={on ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.35 }}><Heart size={18} fill={on ? "currentColor" : "none"} aria-hidden="true" /></motion.span>
      {on ? "Faydalı buldun" : "Faydalı oldu"}<span className="num text-[12px] opacity-70">{n}</span>
    </button>
  );
}

/* Paylaş: telefonda yerel paylaşım, her yerde WhatsApp ve bağlantı kopyalama */
export function ShareBar({ title, path, compact }: { title: string; path: string; compact?: boolean }) {
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => { setUrl(location.origin + path); setNative(typeof navigator !== "undefined" && !!navigator.share); }, [path]);
  const btn = "inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-[15px] font-medium text-ink transition-colors hover:border-ink";
  const done = () => track("share", path);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!compact && <span className="mr-1 text-[14px] text-subtle">Paylaş</span>}
      {native && <button className={btn} onClick={async () => { try { await navigator.share({ title, url }); done(); } catch {} }}><Share2 size={17} aria-hidden="true" />Paylaş</button>}
      <a className={btn} href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`} target="_blank" rel="noreferrer" onClick={done}><MessageCircle size={17} className="text-[#1DA851]" aria-hidden="true" />WhatsApp</a>
      <button className={btn} onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); done(); setTimeout(() => setCopied(false), 2000); } catch {} }}>
        {copied ? <Check size={17} className="text-ok" aria-hidden="true" /> : <Link2 size={17} aria-hidden="true" />}{copied ? "Kopyalandı" : "Bağlantı"}
      </button>
    </div>
  );
}

/* Takvime ekle: Google Takvim bağlantısı + .ics dosyası (iPhone/Outlook) */
const z = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
export function AddToCalendar({ e }: { e: Ev }) {
  const [open, setOpen] = useState(false);
  const s = new Date(e.starts_at), en = e.ends_at ? new Date(e.ends_at) : new Date(s.getTime() + 2 * 3600e3);
  const details = (e.description ?? "") + "\n\nPusula Kütüphane & Kafe";
  const g = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${z(s)}/${z(en)}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(`Pusula · ${e.location}`)}`;
  const ics = (() => {
    const esc = (t: string) => t.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
    const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Pusula//TR", "BEGIN:VEVENT", `UID:${e.id}@pusula`, `DTSTAMP:${z(new Date())}`, `DTSTART:${z(s)}`, `DTEND:${z(en)}`, `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(details)}`, `LOCATION:${esc(`Pusula · ${e.location}`)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    return `data:text/calendar;charset=utf-8,${encodeURIComponent(body)}`;
  })();
  return (
    <div className="relative">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-[15px] font-medium text-ink hover:border-ink"><CalendarPlus size={17} aria-hidden="true" />Takvime ekle</button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="absolute left-0 top-[calc(100%+6px)] z-20 flex w-52 flex-col overflow-hidden rounded-2xl border border-line bg-white text-[14.5px] text-ink shadow-[0_18px_40px_-16px_rgba(0,0,0,.3)]">
            <a href={g} target="_blank" rel="noreferrer" className="px-4 py-3 hover:bg-paper" onClick={() => setOpen(false)}>Google Takvim</a>
            <a href={ics} download={`pusula-${e.id.slice(0, 8)}.ics`} className="border-t border-line px-4 py-3 hover:bg-paper" onClick={() => setOpen(false)}>Apple / Outlook (.ics)</a>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* Etkinliğe geri sayım */
export function Countdown({ to, light }: { to: string; light?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now == null) return <div className="h-[64px]" />;
  const d = Math.max(0, new Date(to).getTime() - now);
  const parts: [number, string][] = [[Math.floor(d / 864e5), "gün"], [Math.floor(d / 36e5) % 24, "saat"], [Math.floor(d / 6e4) % 60, "dk"], [Math.floor(d / 1e3) % 60, "sn"]];
  return (
    <div className="flex gap-2.5" aria-label="Etkinliğe kalan süre">
      {parts.map(([v, l]) => (
        <div key={l} className={`flex min-w-[62px] flex-col items-center rounded-2xl px-3 py-2.5 ${light ? "bg-white/10" : "bg-white"}`}>
          <span className="num text-[24px] leading-none">{String(v).padStart(2, "0")}</span>
          <span className={`mt-1 text-[11.5px] ${light ? "text-white/60" : "text-subtle"}`}>{l}</span>
        </div>
      ))}
    </div>
  );
}

/* Blog listesi: kategori filtresi + öne çıkan yazı */
export function BlogGrid({ posts }: { posts: PostLite[] }) {
  const cats = useMemo(() => [...new Set(posts.map((p) => p.category).filter(Boolean) as string[])], [posts]);
  const [c, setC] = useState<string | null>(null);
  const list = c ? posts.filter((p) => p.category === c) : posts;
  const [first, ...rest] = list;
  return (
    <div className="flex flex-col gap-10">
      {cats.length > 1 && (
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label="Kategoriler">
          {[null, ...cats].map((x) => (
            <button key={x ?? "all"} role="tab" aria-selected={c === x} onClick={() => setC(x)} className={`min-h-10 shrink-0 rounded-full px-4 text-[14.5px] font-medium transition-colors ${c === x ? "bg-ink text-white" : "bg-paper text-ink hover:bg-line"}`}>
              {x ?? "Tümü"}
            </button>
          ))}
        </div>
      )}
      <AnimatePresence mode="wait">
        <motion.div key={c ?? "all"} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="flex flex-col gap-5">
          {first && <PostCard p={first} big />}
          {rest.length > 0 && <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{rest.map((p) => <PostCard key={p.slug} p={p} />)}</div>}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
