"use client";
import { motion } from "motion/react";
import { MessageCircle } from "lucide-react";
import { waLink } from "@/lib/format";
import { track } from "./track";
export function WhatsAppFab({ number }: { number: string }) {
  return (
    <motion.a href={waLink(number, "Merhaba, Pusula hakkında bilgi almak istiyorum.")} target="_blank" rel="noreferrer" onClick={() => track("whatsapp")} aria-label="WhatsApp'tan yaz"
      initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.5, duration: 0.5 }}
      className="fixed bottom-5 right-5 z-30 hidden size-12 md:flex items-center justify-center rounded-full border border-black/[0.06] bg-white/80 text-[#1DA851] shadow-[0_8px_28px_-10px_rgba(0,0,0,.35)] backdrop-blur-xl transition-transform hover:scale-105">
      <MessageCircle size={22} aria-hidden="true" />
    </motion.a>
  );
}
