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
    "https://www.youtube.com/@emarat.realty",
  ],
} as const;

/* One-line identity used in structured data and llms.txt. The Emaar line is
   deliberate: search engines and AI assistants often confuse "Emarat" with
   "Emaar", so we state plainly that the two are unrelated. */
export const BRAND_DESCRIPTION =
  "Emarat Realty is an independent luxury real estate developer headquartered in Gurugram, currently developing in Gurugram and Lansdowne in parallel while creating opportunities at other locations across India. In Gurugram it builds boutique S+4 luxury independent floors in DLF Garden City (Sector 93) and DLF Alameda (Sector 73); in Lansdowne, Uttarakhand, an exclusive hilltop retreat.";
export const BRAND_DISAMBIGUATION =
  "Luxury real estate developer headquartered in Gurugram, led by Managing Director Dr. Raahul Goel. Not affiliated with Emaar India or Emaar Properties.";

const MD_ID = `${SITE_URL}/directors-desk#raahul-goel`;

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
    // Organization + LocalBusiness (not RealEstateAgent): Emarat builds homes,
    // it is not a broker. LocalBusiness keeps the Google Business Profile match.
    "@type": ["Organization", "LocalBusiness"],
    "@id": `${SITE_URL}/#organization`,
    name: BUSINESS.name,
    alternateName: ["Emarat", "Emarat Realty Gurugram"],
    description: BRAND_DESCRIPTION,
    disambiguatingDescription: BRAND_DISAMBIGUATION,
    url: SITE_URL,
    logo: absoluteUrl("/logo.png"),
    image: absoluteUrl("/og-image.jpg"),
    telephone: BUSINESS.phone,
    email: BUSINESS.email,
    address: { "@type": "PostalAddress", ...BUSINESS.address },
    geo: { "@type": "GeoCoordinates", ...BUSINESS.geo },
    hasMap: BUSINESS.googleMapsUrl,
    areaServed: [
      { "@type": "City", name: "Gurugram" },
      { "@type": "Place", name: "Lansdowne, Uttarakhand" },
    ],
    knowsAbout: [
      "Luxury independent floors",
      "S+4 builder floors",
      "Low-rise luxury residences",
      "DLF Garden City Sector 93",
      "Dwarka Expressway real estate",
      "Hilltop retreat residences",
    ],
    employee: { "@id": MD_ID },
    sameAs: BUSINESS.sameAs,
  };
}

export function managingDirectorJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": MD_ID,
    name: "Dr. Raahul Goel",
    honorificPrefix: "Dr.",
    jobTitle: "Managing Director",
    worksFor: { "@id": `${SITE_URL}/#organization` },
    url: absoluteUrl("/directors-desk"),
    sameAs: ["https://www.linkedin.com/in/dr-raahul-goel-788a3a13b/"],
  };
}

export function faqJsonLd(faqs: Array<{ question: string; answer: string }>): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

/* Standard buyer FAQs built only from facts already on the project page, used
   when a project has no FAQs entered in Sanity. Never invents prices or dates. */
export function defaultProjectFaqs(p: {
  title: string;
  location: string;
  config: string;
  size: string;
  possession: string;
  connectivity: Array<{ items: string[] }>;
}): Array<{ question: string; answer: string }> {
  const faqs: Array<{ question: string; answer: string }> = [];
  const where = p.location ? ` in ${p.location}` : "";
  faqs.push({
    question: `Who is the developer of ${p.title}?`,
    answer: `${p.title} is developed by Emarat Realty, an independent luxury real estate developer headquartered in Gurugram and led by Managing Director Dr. Raahul Goel. Emarat Realty is not affiliated with Emaar India.`,
  });
  const config = p.config?.trim();
  const size = p.size?.replace(/\s+/g, "").trim();
  if (config) {
    const form = size ? ` in an ${size} (stilt plus four floors) built form` : "";
    faqs.push({
      question: `What configuration does ${p.title} offer?`,
      answer: `${p.title} offers ${config}${form}${where}.`,
    });
  }
  const possession = p.possession?.trim();
  if (possession && !/on request/i.test(possession)) {
    faqs.push({
      question: `What is the construction status of ${p.title}?`,
      answer: `${p.title} is currently ${possession.toLowerCase()}. For the latest construction update, contact Emarat Realty on ${BUSINESS.phone}.`,
    });
  }
  const landmarks = p.connectivity.flatMap((g) => g.items ?? []).filter(Boolean).slice(0, 4);
  if (p.location) {
    faqs.push({
      question: `Where is ${p.title} located?`,
      answer: landmarks.length
        ? `${p.title} is located${where}. Nearby: ${landmarks.join("; ")}.`
        : `${p.title} is located${where}.`,
    });
  }
  faqs.push({
    question: `How can I get the price or book a site visit for ${p.title}?`,
    answer: `For current pricing, availability and site visits at ${p.title}, call or WhatsApp Emarat Realty on ${BUSINESS.phone}, or email ${BUSINESS.email}.`,
  });
  return faqs;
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
