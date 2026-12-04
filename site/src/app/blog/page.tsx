import type { Metadata } from "next";
import { getPosts } from "@/lib/data";
import { PageHero } from "@/components/page-hero";
import { BlogGrid } from "@/components/engage";
import { Wrap } from "@/components/ui";

export const revalidate = 300;
export const metadata: Metadata = { title: "Blog", description: "Çalışma teknikleri, sınav rehberleri ve deneme analizi üzerine Pusula'dan yazılar.", alternates: { canonical: "/blog" } };

export default async function Blog() {
  const posts = await getPosts("blog");
  return (
    <>
      <PageHero eyebrow="Pusula Blog" title={<>Çalışmanın <span className="band">pusulası.</span></>} lead="Odaklanma, çalışma planı, deneme analizi ve sınav dönemine dair kısa, uygulanabilir yazılar." />
      <section className="pb-28">
        <Wrap>{posts.length ? <BlogGrid posts={posts} /> : <p className="py-20 text-center text-[17px] text-muted">İlk yazılar çok yakında burada.</p>}</Wrap>
      </section>
    </>
  );
}
