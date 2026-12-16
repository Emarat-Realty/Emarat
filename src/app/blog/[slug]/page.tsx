import type { Metadata } from "next";
import Image from "@/components/Image";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/sections/SiteFooter";
import { getPostBySlug } from "@/lib/sanity.client";
import { renderPortableText } from "@/lib/portableText";
import { projects } from "@/lib/projects";
import { projectPath } from "@/lib/projectUrls";
import JsonLd from "@/components/JsonLd";
import { blogPostingJsonLd, breadcrumbJsonLd, toMetaDescription } from "@/lib/seo";

/* Plain text from Portable Text, for meta descriptions. */
function plainText(body: unknown): string {
  if (!Array.isArray(body)) return "";
  return (body as Array<{ _type?: string; style?: string; children?: Array<{ text?: string }> }>)
    .filter((b) => b._type === "block" && (!b.style || b.style === "normal"))
    .map((b) => (b.children ?? []).map((c) => c.text ?? "").join(""))
    .join(" ");
}

/* Keep the brand suffix only when the title still fits Google's ~60 characters. */
function postTitle(title?: string): string {
  if (!title) return "Emarat Realty";
  return title.length <= 44 ? `${title} | Emarat Realty` : title;
}

/* SEO fields an editor set in Sanity win; otherwise derive from the post. */
function postDescription(post: { seo?: { metaDescription?: string }; excerpt?: string; body?: unknown }): string {
  // Excerpts cut off with an ellipsis read badly as a Google snippet; use the
  // opening paragraphs of the post instead.
  const excerpt = post.excerpt && !/…|\.\.\./.test(post.excerpt) ? post.excerpt : "";
  return toMetaDescription(post.seo?.metaDescription || excerpt || plainText(post.body));
}

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

/* The revision date an editor set, ignored when it isn't after publication. */
function revisedOn(post: { publishedAt?: string; updatedAt?: string }): string | undefined {
  if (!post.updatedAt) return undefined;
  if (post.publishedAt && post.updatedAt <= post.publishedAt.slice(0, 10)) return undefined;
  return post.updatedAt;
}

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  const title = post.seo?.metaTitle?.trim() || postTitle(post.title);
  const description = postDescription(post);
  const path = `/blog/${slug}`;
  const updatedAt = revisedOn(post);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      url: path,
      title,
      description,
      ...(post.publishedAt ? { publishedTime: post.publishedAt } : {}),
      ...(updatedAt ? { modifiedTime: updatedAt } : {}),
      ...(post.mainImage?.asset?.url ? { images: [{ url: post.mainImage.asset.url }] } : {}),
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const img = post.mainImage?.asset?.url as string | undefined;
  const updatedAt = revisedOn(post);

  return (
    <>
      <SiteNav />
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: post.title ?? "Article", path: `/blog/${slug}` },
          ]),
          blogPostingJsonLd({
            title: post.title ?? "Emarat Realty",
            path: `/blog/${slug}`,
            description: postDescription(post),
            image: img,
            datePublished: post.publishedAt,
            dateModified: updatedAt,
            authorName: post.author?.name,
          }),
        ]}
      />
      <main className="theme-light">
        {/* Hero image */}
        {img && (
          <div className="relative h-[34svh] min-h-[200px] w-full overflow-hidden lg:h-[85svh]">
            <Image
              src={img}
              alt={post.title ?? ""}
              fill
              priority
              sizes="100vw"
              className="object-cover"
              style={{ filter: "sepia(0.12) saturate(0.88) brightness(0.82)" }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          </div>
        )}

        <article className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 sm:py-[50px] lg:px-10 lg:py-[100px]">
          {/* Meta */}
          <div className="mb-6 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">
            {post.publishedAt && (
              <span>
                {updatedAt ? "Published " : ""}
                {formatDate(post.publishedAt)}
              </span>
            )}
            {updatedAt && <span>Updated {formatDate(updatedAt)}</span>}
          </div>

          <h1 className="font-display text-3xl leading-tight lg:text-5xl">
            {post.title}
          </h1>

          {post.body && (
            <div className="prose prose-neutral mt-10 max-w-none text-[color:var(--muted)] lg:text-lg [&_p]:leading-relaxed [&_p]:mt-5 first:[&_p]:mt-0 [&_strong]:text-[color:var(--fg)] [&_a]:text-[color:var(--accent)] [&_a]:underline">
              {renderPortableText(post.body)}
            </div>
          )}

          <section className="mt-16 border-t border-[color:var(--line)] pt-8">
            <h2 className="font-display text-2xl lg:text-4xl">Explore our independent floors</h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {projects.map((p) => (
                <li key={p.slug}>
                  <Link href={projectPath(p.slug)} className="text-[color:var(--accent)] hover:underline">
                    {p.title}
                  </Link>
                  <p className="mt-1 text-sm text-[color:var(--muted)]">{p.location}</p>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-12 border-t border-[color:var(--line)] pt-8">
            <Link
              href="/blog"
              className="text-sm uppercase tracking-[0.2em] text-[color:var(--accent)] hover:underline"
            >
              ← Back to Blog
            </Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
