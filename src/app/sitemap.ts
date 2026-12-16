import type { MetadataRoute } from "next";
import { client } from "@/sanity/lib/client";
import { projectSlugs } from "@/lib/projects";
import { projectPath } from "@/lib/projectUrls";

const BASE = "https://www.emaratrealty.com";

// Refresh hourly so Sanity edits and new pages appear without a redeploy.
export const revalidate = 3600;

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
  try {
    [sanityProjects, upcoming, posts, landingPages] = await Promise.all([
      client.fetch(`*[_type == "project" && defined(slug.current)]{ "slug": slug.current, _updatedAt }`),
      client.fetch(`*[_type == "upcomingProjectsPage"][0].projects[].slug`),
      client.fetch(`*[_type == "post" && defined(slug.current)]{ "slug": slug.current, _updatedAt }`),
      // SEO landing pages served by src/app/[slug]
      client.fetch(`*[_type == "seoLandingPage" && defined(slug.current)]{ "slug": slug.current, _updatedAt }`),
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
    ...STATIC_ROUTES.map(({ path, priority }) => ({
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
