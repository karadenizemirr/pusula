"use client";
import { motion } from "motion/react";
import { MessageCircle } from "lucide-react";
import { waLink } from "@/lib/format";
import { track } from "./track";
export function WhatsAppFab({ number }: { number: string }) {
  return (
    <motion.a href={waLink(number, "Merhaba, Pusula hakkında bilgi almak istiyorum.")} target="_blank" rel="noreferrer" onClick={() => track("whatsapp")} aria-label="WhatsApp'tan yaz"
      initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 1.2, type: "spring", stiffness: 260, damping: 18 }} whileHover={{ scale: 1.08 }}
      className="fixed bottom-5 right-5 z-30 flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(37,211,102,.7)]">
      <MessageCircle size={26} aria-hidden="true" />
    </motion.a>
  );
}
