"use client";
import { useEffect } from "react";
import { useQuick } from "@/components/quick";



export function Opener({ ac }: { ac?: string }) {
  const q = useQuick();
  useEffect(() => {
    const t = setTimeout(() => {
      if (ac === "palette") q.palette(); else if (ac === "actions") q.actions(); else if (ac === "new") q.newMember();
      else if (ac === "sell") q.sell("m1"); else if (ac === "member") q.member("m1"); else if (ac === "expense") q.expense();
    }, 300);
    return () => clearTimeout(t);
  }, [ac, q]);
  return null;
}

