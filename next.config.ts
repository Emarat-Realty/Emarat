import type { NextConfig } from "next";
import { withBotId } from "botid/next/config";
import { PROJECT_URL_SLUGS, projectPath } from "./src/lib/projectUrls";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    // /videos and /images files aren't content-hashed (their names can be
    // reused when the source is swapped), so cache for a day rather than
    // claiming "immutable" — still cuts repeat-visit bandwidth without
    // risking a stale hero video for a year after an update.
    return [
      {
        source: "/videos/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
      {
        source: "/images/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
    ];
  },
  async redirects() {
    // Legacy URLs from the previous site. Blog posts still link to them and
    // they may hold external backlinks, so redirect to the closest current
    // equivalent rather than 404.
    return [
      {
        source: "/dlf-garden-city-plots-in-sector-93-gurgaon.html",
        destination: "/blog/buy-dlf-garden-city-plots-in-gurgaon-emarat-realty",
        permanent: true,
      },
      {
        source: "/dlf-independent-floors-in-gurgaon-phase-3.html",
        destination: "/blog/dlf-independent-floors-phase-3-luxury-living-in-gurgaon",
        permanent: true,
      },
      {
        source: "/dlf-residential-projects-in-gurgaon-sector-93.html",
        destination: "/projects",
        permanent: true,
      },
      // Page URLs from the old static site that Google still lists.
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/about-us.html", destination: "/about", permanent: true },
      ...["about", "contact", "careers", "projects", "upcoming-projects", "news", "blog"].map((page) => ({
        source: `/${page}.html`,
        destination: `/${page}`,
        permanent: true,
      })),
      // Remaining old-site URLs that Search Console reports as 404 (Dec 2026).
      { source: "/privacy-policy.html", destination: "/privacy-policy", permanent: true },
      { source: "/our-team.html", destination: "/about", permanent: true },
      { source: "/chairmans-desk.html", destination: "/directors-desk", permanent: true },
      { source: "/c2at-dlf-garden-city.html", destination: projectPath("c2"), permanent: true },
      { source: "/ea-04-almeda.html", destination: projectPath("ea04"), permanent: true },
      { source: "/project-5-alameda.html", destination: projectPath("ea04"), permanent: true },
      // The numbers don't say which project these were, so send them to the list.
      { source: "/project-:number(\\d+)-dlf-garden-city.html", destination: "/projects", permanent: true },
      // WordPress archive and feed URLs from the old blog.
      { source: "/blog/:archive(category|tag|page)/:path*", destination: "/blog", permanent: true },
      { source: "/blog/feed", destination: "/blog", permanent: true },
      { source: "/blog/comments/feed", destination: "/blog", permanent: true },
      // Common mistyped section URLs.
      { source: "/blogs", destination: "/blog", permanent: true },
      { source: "/blogs/:slug", destination: "/blog/:slug", permanent: true },
      { source: "/blog/index.html", destination: "/blog", permanent: true },
      { source: "/project", destination: "/projects", permanent: true },
      { source: "/upcoming-project", destination: "/upcoming-projects", permanent: true },
      // Blog post renamed in Sanity so its URL matches its title.
      {
        source: "/blog/emarat-realty-independent-house-for-sale-in-gurgaon-under-40-lakhs",
        destination: "/blog/rent-vs-buy-in-gurgaon",
        permanent: true,
      },
      // Short project URLs → descriptive ones (keep in sync with src/lib/projectUrls.ts).
      ...Object.entries(PROJECT_URL_SLUGS).map(([key, pretty]) => ({
        source: `/projects/${key}`,
        destination: `/projects/${pretty}`,
        permanent: true,
      })),
    ];
  },
  images: {
    // Serve modern formats; AVIF first for the best compression.
    formats: ["image/avif", "image/webp"],
    // Optimized images are content-hashed, so they can cache for a year.
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
      },
      {
        // Still used by team / director portrait placeholders.
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default withBotId(nextConfig);
