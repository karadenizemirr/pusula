"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MessageCircle } from "lucide-react";
import { waLink } from "@/lib/format";
import { track } from "./track";

/** Mobilde, hero geçildikten sonra altta beliren ön kayıt çubuğu. Form görünürken gizlenir. */
export function MobileCta({ whatsapp }: { whatsapp: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const f = () => {
      const form = document.getElementById("onkayit");
      const r = form?.getBoundingClientRect();
      const nearForm = r ? r.top < window.innerHeight && r.bottom > 0 : false;
      setShow(window.scrollY > 640 && !nearForm);
    };
    f(); window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2.5 border-t border-black/[0.06] bg-white/85 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl md:hidden">
          <Link href="/#onkayit" className="flex min-h-12 flex-1 items-center justify-center rounded-full bg-brand text-[16px] font-medium text-white">Ön kayıt ol</Link>
          <a href={waLink(whatsapp, "Merhaba, Pusula hakkında bilgi almak istiyorum.")} target="_blank" rel="noreferrer" onClick={() => track("whatsapp")} aria-label="WhatsApp'tan yaz"
            className="flex size-12 items-center justify-center rounded-full bg-paper text-[#1DA851]"><MessageCircle size={22} aria-hidden="true" /></a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
