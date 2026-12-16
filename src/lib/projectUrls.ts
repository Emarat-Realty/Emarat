/*
  Public, descriptive URLs for project pages.

  Content (Sanity documents and src/lib/projects.ts) is still keyed by the short
  internal slug ("c2"). The website shows the descriptive slug instead, and the
  old short URLs 301-redirect to it (see next.config.ts), so existing links and
  any backlinks keep working.

  To give a new project a descriptive URL, add one line here and a matching
  redirect in next.config.ts. Projects without an entry keep their CMS slug.
*/

export const PROJECT_URL_SLUGS: Record<string, string> = {
  c2: "c2-dlf-garden-city-sector-93-gurugram",
  c5: "c5-dlf-garden-city-sector-93-gurugram",
  e11: "e11-dlf-garden-city-sector-93-gurugram",
  ea04: "ea04-alameda-sector-73-gurugram",
};

/* Internal key → public URL slug. */
export function projectUrlSlug(key: string): string {
  return PROJECT_URL_SLUGS[key.toLowerCase()] ?? key;
}

/* Internal key → public path, e.g. "c2" → "/projects/c2-dlf-garden-city-sector-93-gurugram". */
export function projectPath(key: string): string {
  return `/projects/${projectUrlSlug(key)}`;
}

/* CMS-authored links may still use the short form ("/projects/c2"); point them
   straight at the public URL so visitors and crawlers skip the redirect. */
export function resolveProjectHref(href: string): string {
  const match = href.match(/^\/projects\/([^/?#]+)(.*)$/);
  return match ? `${projectPath(match[1])}${match[2]}` : href;
}

/* Public URL slug (or a legacy short slug) → internal key used to fetch content. */
export function projectKeyFromUrlSlug(urlSlug: string): string {
  const lower = urlSlug.toLowerCase();
  const match = Object.entries(PROJECT_URL_SLUGS).find(([, pretty]) => pretty === lower);
  return match ? match[0] : urlSlug;
}
