import type { MetadataRoute } from "next";
import { client } from "@/sanity/lib/client";
import { projectSlugs } from "@/lib/projects";
import { projectPath } from "@/lib/projectUrls";

const BASE = "https://www.emaratrealty.com";

// Built on request: the hourly-revalidated copy stayed frozen at the last
// deploy, so Sanity edits and new pages never reached Google.
export const dynamic = "force-dynamic";
const FRESH = { cache: "no-store" } as const;

/* Static fallback — mirrors the hardcoded pages under /upcoming-projects/[slug]. */
const UPCOMING_FALLBACK = ["bhimtal", "goa", "lakefarms", "lansdowne"];

const STATIC_ROUTES: Array<{ path: string; priority: number }> = [
  { path: "", priority: 1 },
  { path: "/projects", priority: 0.9 },
  { path: "/upcoming-projects", priority: 0.8 },
  { path: "/about", priority: 0.7 },
  { path: "/blog", priority: 0.7 },
  { path: "/news", priority: 0.5 },
  { path: "/directors-desk", priority: 0.5 },
  { path: "/careers", priority: 0.5 },
  { path: "/contact", priority: 0.6 },
];

type Entry = { slug: string; _updatedAt: string };

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // lastModified is set only where Sanity gives a real edit date; a made-up
  // "now" on every request teaches Google to ignore the field.
  let sanityProjects: Entry[] = [];
  let upcoming: Array<string | null> = [];
  let posts: Entry[] = [];
  let landingPages: Entry[] = [];
  let newsCount = 0;
  try {
    [sanityProjects, upcoming, posts, landingPages, newsCount] = await Promise.all([
      client.fetch(`*[_type == "project" && defined(slug.current)]{ "slug": slug.current, _updatedAt }`, {}, FRESH),
      client.fetch(`*[_type == "upcomingProjectsPage"][0].projects[].slug`, {}, FRESH),
      client.fetch(`*[_type == "post" && defined(slug.current)]{ "slug": slug.current, _updatedAt }`, {}, FRESH),
      // SEO landing pages served by src/app/[slug]
      client.fetch(`*[_type == "seoLandingPage" && defined(slug.current)]{ "slug": slug.current, _updatedAt }`, {}, FRESH),
      // An empty News page stays out until there is an article to show.
      client.fetch(`count(*[_type == "newsArticle"])`, {}, FRESH),
    ]);
  } catch {
    /* Sanity unreachable — fall back to the static route lists below. */
  }

  const projectDates = new Map((sanityProjects ?? []).map((p) => [p.slug.toLowerCase(), p._updatedAt]));
  const projectKeys = [
    ...new Set([...projectSlugs.map((s) => s.toLowerCase()), ...projectDates.keys()]),
  ];
  const upcomingPaths = [
    ...new Set([...UPCOMING_FALLBACK, ...(upcoming ?? []).filter((s): s is string => !!s)]),
  ].map((s) => `/upcoming-projects/${s}`);

  return [
    ...STATIC_ROUTES.filter((r) => r.path !== "/news" || newsCount > 0).map(({ path, priority }) => ({
      url: `${BASE}${path}`,
      priority,
    })),
    ...projectKeys.map((key) => ({
      url: `${BASE}${projectPath(key)}`,
      lastModified: projectDates.get(key),
      priority: 0.8,
    })),
    ...upcomingPaths.map((path) => ({
      url: `${BASE}${path}`,
      priority: 0.8,
    })),
    ...(landingPages ?? []).map((p) => ({
      url: `${BASE}/${p.slug}`,
      lastModified: p._updatedAt,
      priority: 0.7,
    })),
    ...(posts ?? []).map((p) => ({
      url: `${BASE}/blog/${p.slug}`,
      lastModified: p._updatedAt,
      priority: 0.6,
    })),
  ];
}
