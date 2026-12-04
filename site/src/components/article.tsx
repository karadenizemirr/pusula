import Image from "next/image";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { Post } from "@/lib/data";
import { fmt } from "@/lib/format";
import { Body } from "@/lib/body";
import { LikeButton, ReadProgress, ShareBar, ViewPing } from "./engage";
import { EventCard } from "./event-card";
import { Meta, PostCard, postHref } from "./post-card";
import { Mark } from "./compass";
import { Btn, More, Wrap } from "./ui";

export function Article({ p }: { p: Post }) {
  const blog = p.kind === "blog";
  const path = postHref(p);
  return (
    <>
      <ReadProgress />
      <ViewPing slug={p.slug} />
      <article className="pb-24">
        <Wrap className="flex max-w-[760px] flex-col gap-5 pt-10 sm:pt-16">
          <Link href={blog ? "/blog" : "/etkinlikler#duyurular"} className="inline-flex items-center gap-0.5 self-start text-[15px] text-brand hover:underline"><ChevronLeft size={17} aria-hidden="true" />{blog ? "Blog" : "Etkinlik ve duyurular"}</Link>
          <Meta p={p} />
          <h1 className="display text-[38px] leading-[1.08] sm:text-[54px]">{p.title}</h1>
          {p.excerpt && <p className="text-[19px] leading-[1.5] text-muted sm:text-[21px]">{p.excerpt}</p>}
          <div className="flex items-center gap-3 border-y border-line py-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-paper"><Mark className="h-4 w-auto" /></span>
            <span className="flex flex-col"><span className="text-[15px] font-semibold">Pusula Ekibi</span><span className="text-[13px] text-subtle">{p.published_at ? fmt(p.published_at, { day: "numeric", month: "long", year: "numeric" }) : ""}{p.views > 20 ? ` · ${p.views} okunma` : ""}</span></span>
          </div>
        </Wrap>
        {p.cover_url && <Wrap className="my-10 max-w-[1000px]"><div className="relative aspect-[16/9] overflow-hidden rounded-[28px]"><Image src={p.cover_url} alt="" fill priority sizes="(max-width: 1000px) 100vw, 1000px" className="object-cover" /></div></Wrap>}
        <Wrap className="mt-8 max-w-[760px]">
          <Body text={p.body} />
          {p.event && <div className="mt-10 flex flex-col gap-3"><span className="text-[14px] font-semibold text-subtle">İlgili etkinlik</span><EventCard e={p.event} /></div>}
          <div className="mt-12 flex flex-col gap-5 border-t border-line pt-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <LikeButton slug={p.slug} initial={p.likes} />
              <ShareBar title={p.title} path={path} />
            </div>
          </div>
          <div className="mt-12 flex flex-col items-start gap-4 rounded-[28px] bg-night p-8 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div className="flex flex-col gap-1.5">
              <span className="text-[22px] font-semibold tracking-[-0.02em]">{blog ? "Okuduğunu uygulamak için sessiz bir masa." : "Yerini şimdiden ayır."}</span>
              <span className="text-[15px] text-white/65">Ön kayıt ücretsiz; aylık pakette ilk ay %10 indirim.</span>
            </div>
            <Btn href="/#onkayit" kind="yellow" big>Ön kayıt ol</Btn>
          </div>
        </Wrap>
        {p.related.length > 0 && (
          <Wrap className="mt-24 flex flex-col gap-8">
            <div className="flex items-end justify-between gap-4"><h2 className="display text-[30px] sm:text-[36px]">{blog ? "Bunları da oku." : "Diğer duyurular."}</h2><More href={blog ? "/blog" : "/etkinlikler#duyurular"}>Tümü</More></div>
            <div className="grid gap-5 md:grid-cols-3">{p.related.map((r) => <PostCard key={r.slug} p={r} />)}</div>
          </Wrap>
        )}
      </article>
    </>
  );
}

export function articleJsonLd(p: Post, base: string) {
  return {
    "@context": "https://schema.org", "@type": p.kind === "blog" ? "BlogPosting" : "NewsArticle", headline: p.title, description: p.excerpt ?? undefined,
    datePublished: p.published_at ?? undefined, author: { "@type": "Organization", name: "Pusula Kütüphane & Kafe" },
    publisher: { "@type": "Organization", name: "Pusula Kütüphane & Kafe", logo: { "@type": "ImageObject", url: `${base}/logo.svg` } },
    mainEntityOfPage: `${base}${postHref(p)}`, ...(p.cover_url ? { image: p.cover_url } : {}),
  };
}
