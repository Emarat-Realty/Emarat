/*
  Site-wide SEO constants and structured-data (JSON-LD) builders.

  BUSINESS mirrors the pinned Google Business Profile listing for Emarat Realty
  (2nd Floor, Sector-15, Civil Lines, Gurugram). Keep name, address and phone
  identical to that listing everywhere — Google cross-checks them (NAP).
*/

export const SITE_URL = "https://www.emaratrealty.com";
export const SITE_NAME = "Emarat Realty";

export const BUSINESS = {
  name: SITE_NAME,
  phone: "+91 84509 84509",
  phoneE164: "+918450984509",
  email: "info@emaratrealty.com",
  address: {
    streetAddress: "2nd Floor, Sector-15, Civil Lines",
    addressLocality: "Gurugram",
    addressRegion: "Haryana",
    postalCode: "122001",
    addressCountry: "IN",
  },
  geo: { latitude: 28.4587186, longitude: 77.0343546 },
  googleMapsUrl: "https://www.google.com/maps/place/?q=place_id:ChIJZRF6XAAZDTkRjlf8NxH7sRE",
  sameAs: [
    "https://www.instagram.com/emarat.realty/",
    "https://www.facebook.com/emaratrealty1/",
    "https://www.linkedin.com/company/emarat-realty/",
    "https://x.com/Emaratrealty",
  ],
} as const;

/* Absolute URL for a site path ("/projects" → "https://www.emaratrealty.com/projects"). */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path === "/" ? "" : path.startsWith("/") ? path : `/${path}`}`;
}

/* Trim a description to Google's ~160-character snippet without cutting a word. */
export function toMetaDescription(text: string | undefined | null, max = 158): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 0)).replace(/[\s,;:.–—-]+$/, "")}…`;
}

type JsonLdObject = Record<string, unknown>;

export function organizationJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": ["RealEstateAgent", "Organization"],
    "@id": `${SITE_URL}/#organization`,
    name: BUSINESS.name,
    url: SITE_URL,
    logo: absoluteUrl("/logo.png"),
    image: absoluteUrl("/og-image.jpg"),
    telephone: BUSINESS.phone,
    email: BUSINESS.email,
    address: { "@type": "PostalAddress", ...BUSINESS.address },
    geo: { "@type": "GeoCoordinates", ...BUSINESS.geo },
    hasMap: BUSINESS.googleMapsUrl,
    areaServed: { "@type": "City", name: "Gurugram" },
    sameAs: BUSINESS.sameAs,
  };
}

export function websiteJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "en-IN",
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/* A residential project (independent floors / apartments) and where it is. */
export function residenceJsonLd(p: {
  name: string;
  path: string;
  description?: string;
  location?: string;
  image?: string;
}): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "Residence",
    name: p.name,
    url: absoluteUrl(p.path),
    ...(p.description ? { description: p.description } : {}),
    ...(p.image ? { image: absoluteUrl(p.image) } : {}),
    ...(p.location
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: p.location,
            addressLocality: "Gurugram",
            addressRegion: "Haryana",
            addressCountry: "IN",
          },
        }
      : {}),
    provider: { "@id": `${SITE_URL}/#organization` },
  };
}

export function blogPostingJsonLd(p: {
  title: string;
  path: string;
  description?: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  authorName?: string;
}): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: p.title.slice(0, 110),
    url: absoluteUrl(p.path),
    mainEntityOfPage: absoluteUrl(p.path),
    ...(p.description ? { description: p.description } : {}),
    ...(p.image ? { image: [absoluteUrl(p.image)] } : {}),
    ...(p.datePublished ? { datePublished: p.datePublished } : {}),
    ...(p.dateModified ? { dateModified: p.dateModified } : {}),
    author: p.authorName
      ? { "@type": "Person", name: p.authorName }
      : { "@id": `${SITE_URL}/#organization` },
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}
