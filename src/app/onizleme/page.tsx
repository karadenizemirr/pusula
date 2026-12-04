import { notFound } from "next/navigation";
import { Shell } from "@/components/sidebar";
import { Opener, PreviewBody } from "./client";

/* Yerel tasarım önizlemesi. Canlıda (production) ya da bayrak yoksa 404 döner. */
export default async function Onizleme({ searchParams }: { searchParams: Promise<{ ac?: string }> }) {
  if (process.env.PANEL_PREVIEW !== "1" || process.env.NODE_ENV === "production") notFound();
  const { ac } = await searchParams;
  async function clock() { "use server"; }
  return (
    <Shell name="Emirhan Karadeniz" role="admin" onShift="08.24" clockAction={clock} occ={{ inside: 31, total: 72, pct: 43, odak: 24, meydan: 7, capOdak: 48, capMeydan: 24 }}>
      <Opener ac={ac} />
      <PreviewBody />
    </Shell>
  );
}
