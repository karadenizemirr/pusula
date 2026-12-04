import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { MotionProvider } from "@/components/motion-provider";
import "./globals.css";
import { getSite } from "@/lib/data";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Track } from "@/components/track";
import { WhatsAppFab } from "@/components/whatsapp-fab";
import { MobileCta } from "@/components/mobile-cta";

const inter = localFont({ src: "../fonts/Inter.woff2", variable: "--font-inter", weight: "100 900", display: "swap" });
const unbounded = localFont({ src: "../fonts/Unbounded.woff2", variable: "--font-unbounded", weight: "200 900", display: "swap" });
const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://pusula-site-tawny.vercel.app";

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getSite().catch(() => ({ site: null }));
  const seo = site?.seo ?? { title: "Pusula Kütüphane & Kafe · Ardahan", description: "Ardahan'da kütüphane kafe.", image: "" };
  return {
    metadataBase: new URL(BASE),
    title: { default: seo.title, template: `%s · Pusula Kütüphane & Kafe` },
    description: seo.description,
    openGraph: { type: "website", locale: "tr_TR", siteName: "Pusula Kütüphane & Kafe", title: seo.title, description: seo.description, ...(seo.image ? { images: [seo.image] } : {}) },
    alternates: { canonical: "/" },
  };
}
export const viewport: Viewport = { themeColor: "#ffffff" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const data = await getSite().catch(() => null);
  const site = data?.site;
  return (
    <html lang="tr" className={`${inter.variable} ${unbounded.variable}`}>
      <body className="font-sans">
        <MotionProvider>
          <a href="#icerik" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">İçeriğe geç</a>
          <Header site={site} hasEvents={!!data?.events.length} />
          <main id="icerik">{children}</main>
          <Footer site={site} />
          {site?.whatsapp && <><WhatsAppFab number={site.whatsapp} /><MobileCta whatsapp={site.whatsapp} /></>}
          <Track />
          {site && <LocalBusiness site={site} faqs={data?.faqs ?? []} />}
        </MotionProvider>
      </body>
    </html>
  );
}

function LocalBusiness({ site, faqs }: { site: NonNullable<Awaited<ReturnType<typeof getSite>>["site"]>; faqs: { q: string; a: string }[] }) {
  const ld = {
    "@context": "https://schema.org", "@type": "LocalBusiness", name: "Pusula Kütüphane & Kafe", url: BASE, telephone: site.phone,
    address: { "@type": "PostalAddress", streetAddress: site.address || undefined, addressLocality: "Ardahan", addressCountry: "TR" },
    image: `${BASE}/img/odak.webp`, description: site.seo.description, priceRange: "₺₺", areaServed: "Ardahan",
    sameAs: site.instagram ? [`https://instagram.com/${site.instagram.replace(/^@/, "")}`] : undefined,
  };
  const faq = faqs.length ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) } : null;
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />{faq && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />}</>;
}
