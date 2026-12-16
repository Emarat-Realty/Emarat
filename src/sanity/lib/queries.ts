import { defineQuery } from "next-sanity";

export const SITE_SETTINGS_QUERY = defineQuery(`
  *[_type == "siteSettings"][0] {
    siteTitle,
    siteDescription,
    "ogImage": ogImage.asset->url,
    contact {
      phone, phoneHours, email, emailNote, address
    },
    socialLinks[] { platform, url },
    nav[] {
      label,
      href,
      dropdown[] { label, href }
    },
    footer {
      "image": image.asset->url,
      headline,
      tagline,
      addressLines,
      columns[] {
        heading,
        links[] { label, href }
      },
      contactHeading,
      officeHours,
      copyright,
      legalNote
    },
    emailNotifications {
      enabled, fromName, subject, heading, body, signature
    }
  }
`);

/* Shared projections for the simple Hero + SEO page singletons. */
const HERO_FIELDS = `
  hero {
    eyebrow, titleTop, titleBottom, subtitle, trailing,
    "bgImage": bgImage.asset->url
  }
`;
const SEO_FIELDS = `
  seo {
    metaTitle, metaDescription,
    "ogImage": ogImage.asset->url
  }
`;

/* Build a query for a Hero+SEO page singleton by document type. */
export function pageQuery(type: string) {
  return `*[_type == "${type}"][0] { ${HERO_FIELDS}, ${SEO_FIELDS} }`;
}

export const HOME_PAGE_QUERY = defineQuery(`
  *[_type == "homePage"][0] {
    "heroBlocks": heroBlocks[]{ _key, heading },
    scrollCue,
    "gallery": gallery[]{
      _key,
      "src": image.asset->url,
      label
    },
    about {
      heading1,
      heading2,
      description,
      "services": services[]{ _key, title, subtitle },
      "image": image.asset->url,
      imageCaption
    },
    approach {
      heading1,
      heading2,
      heading3,
      "values": values[]{
        _key,
        no,
        title,
        body,
        "img": image.asset->url,
        alt
      }
    },
    contact {
      heading1,
      heading2,
      phone,
      phoneHref,
      phoneHours,
      email,
      emailNote,
      address,
      lead,
      namePlaceholder,
      phonePlaceholder,
      emailPlaceholder,
      categoryPlaceholder,
      categoryOptions,
      privacy,
      submitLabel,
      callLabel,
      emailLabel,
      visitLabel
    },
    location {
      eyebrow,
      "places": places[]{
        _key, name, headingLine1, headingLine2, feature, icon, body,
        "image": image.asset->url
      }
    },
    statement {
      eyebrow, lead, rest, body, ctaLabel, ctaHref,
      "image": image.asset->url
    },
    gallerySection { heading1, heading2, scrollHint, swipeHint },
    newsSection { heading1, heading2, allLabel, allHref },
    projectsSection { heading1, heading2, allLabel, allHref },
    designTwo {
      introEyebrow,
      elegant { title, buttonLabel, buttonHref },
      iconic { line1, line2, watermark, ctaLabel, ctaHref },
      residences { eyebrow, heading1, heading2, allLabel, allHref, locationLabel, configLabel, viewLabel },
      principles { heading3, heading1, heading2 },
      news { eyebrow, heading1, heading2, allLabel, allHref },
      stickyReveal { heading, slides[]{ line1, line2, body } },
      holidayHomes { eyebrow, heading, subheading, beachLabel, mountainLabel, exploreLabel },
      contact { eyebrow, lead, namePlaceholder, phonePlaceholder, categoryPlaceholder, categoryOptions, submitLabel, privacy }
    },
    ${SEO_FIELDS}
  }
`);

export const ABOUT_PAGE_QUERY = defineQuery(`
  *[_type == "aboutPage"][0] {
    ${HERO_FIELDS},
    intro {
      heading1, heading2, paragraph, highlights
    },
    community {
      heading1, heading2, blurb,
      "initiatives": initiatives[]{ _key, name, body }
    },
    leadership {
      quote, body, personName, personRole, personInitials,
      primaryCtaLabel, primaryCtaHref, secondaryCtaLabel, secondaryCtaHref
    },
    ${SEO_FIELDS}
  }
`);

export const DIRECTORS_DESK_PAGE_QUERY = defineQuery(`
  *[_type == "directorsDeskPage"][0] {
    ${HERO_FIELDS},
    portrait { personName, personRole, "image": image.asset->url },
    quote { line1, line2 },
    message,
    signatureName,
    cta { heading, body, primaryLabel, primaryHref, secondaryLabel, secondaryHref },
    ${SEO_FIELDS}
  }
`);

export const CAREERS_PAGE_QUERY = defineQuery(`
  *[_type == "careersPage"][0] {
    ${HERO_FIELDS},
    pillarsHeading { heading1, heading2 },
    "pillars": pillars[]{ _key, n, title, body },
    areasHeading { heading1, heading2 },
    areas,
    apply { heading1, heading2, body, cardLabel, email, hours, office, buttonLabel },
    ${SEO_FIELDS}
  }
`);

export const CONTACT_PAGE_QUERY = defineQuery(`
  *[_type == "contactPage"][0] {
    ${HERO_FIELDS},
    form {
      heading1, heading2, nameLabel, namePlaceholder, phoneLabel, phonePlaceholder,
      emailLabel, emailPlaceholder, subjectLabel, subjectPlaceholder,
      messageLabel, messagePlaceholder, consent, privacy, submitLabel
    },
    office {
      label, addressLines, phoneLabel, phone, emailLabel, email, hoursLabel, hours,
      "socials": socials[]{ _key, label, href }
    },
    map { title, embedUrl },
    ${SEO_FIELDS}
  }
`);

export const UPCOMING_PROJECTS_PAGE_QUERY = defineQuery(`
  *[_type == "upcomingProjectsPage"][0] {
    ${HERO_FIELDS},
    "projects": projects[]{ _key, slug, title, tagline, location, status, body, "heroImage": heroImage.asset->url },
    cta { heading, body, buttonLabel, buttonHref },
    ${SEO_FIELDS}
  }
`);

export const NEWS_PAGE_QUERY = defineQuery(`
  *[_type == "newsPage"][0] {
    ${HERO_FIELDS},
    featuredLabel, readArticleLabel, gridHeading, authorFallback, emptyTitle, emptyBody,
    newsletter { heading1, heading2, placeholder, buttonLabel, note },
    ${SEO_FIELDS}
  }
`);

export const PROJECTS_PAGE_QUERY = defineQuery(`
  *[_type == "projectsPage"][0] {
    ${HERO_FIELDS},
    filter { allLabel, "links": links[]{ _key, label, href }, trailing },
    cardButtons { viewLabel, enquireLabel, configLabel, sizesLabel },
    additionalHeading,
    "additional": additional[]{ _key, name, location, type },
    cta { heading, body, buttonLabel, buttonHref },
    detail {
      breadcrumbHome, breadcrumbProjects, heroEnquireLabel, heroFloorPlansLabel,
      navOverview, navAmenities, navFloorPlans, navGallery, navLocation, navEnquire,
      overviewHeading1, overviewHeading2, amenitiesHeading, amenitiesBlurb,
      floorPlansHeading, floorPlansBlurb, floorPlansRequestLabel, floorPlansBadge, galleryHeading,
      connectivityHeading1, connectivityHeading2, connectivityBlurb,
      enquiryHeading, enquiryBlurb, enquiryPhone, enquiryEmail, enquirySubmitLabel,
      enquiryInterestedLabel, enquiryNameLabel, enquiryNamePlaceholder,
      enquiryPhoneLabel, enquiryPhonePlaceholder, enquiryEmailLabel, enquiryEmailPlaceholder,
      enquiryConfigLabel, enquiryConfigPlaceholder, enquiryConfigOptions,
      enquiryMessageLabel, enquiryMessagePlaceholder, enquiryPrivacy
    },
    ${SEO_FIELDS}
  }
`);

export const PROJECTS_LISTING_QUERY = defineQuery(`
  *[_type == "project"] | order(no asc) {
    "slug": slug.current,
    no, title, location, status, config, size,
    "heroImage": heroImage.asset->url,
    "sliderImage": sliderImage.asset->url,
    tagline,
    excerpt,
    "stats": stats[]{ _key, label, value }
  }
`);

export const PROJECT_SLUGS_QUERY = defineQuery(`
  *[_type == "project"].slug.current
`);

export const PROJECT_BY_SLUG_QUERY = defineQuery(`
  *[_type == "project" && slug.current == $slug][0] {
    "slug": slug.current,
    no, title, shortName, tagline, location, status,
    config, size, possession, rera, mapQuery,
    "heroImage": heroImage.asset->url,
    "overviewImage": overviewImage.asset->url,
    "overview": overview[],
    "stats": stats[]{ _key, label, value },
    "amenities": amenities[]{ _key, name, icon },
    "floorPlans": floorPlans[]{
      _key, id, label,
      "config": config,
      "image": image.asset->url,
      "specs": specs[]{ _key, label, value }
    },
    "gallery": gallery[]{
      _key,
      "src": image.asset->url,
      label
    },
    "connectivity": connectivity[]{
      _key, category, items
    },
    "highlights": coalesce(highlights, [])
  }
`);

export const POSTS_QUERY = defineQuery(`
  *[_type == "post"] | order(publishedAt desc) {
    _id, title, slug, excerpt, publishedAt,
    mainImage { asset->{ url } },
    "coverImage": coalesce(mainImage.asset->url, body[_type == "image"][0].asset->url)
  }
`);

export const PRIVACY_POLICY_PAGE_QUERY = defineQuery(`
  *[_type == "privacyPolicyPage"][0] {
    ${HERO_FIELDS},
    effectiveDate,
    body,
    ${SEO_FIELDS}
  }
`);

export const TERMS_PAGE_QUERY = defineQuery(`
  *[_type == "termsPage"][0] {
    ${HERO_FIELDS},
    effectiveDate,
    body,
    ${SEO_FIELDS}
  }
`);

export const NEWS_ARTICLES_QUERY = defineQuery(`
  *[_type == "newsArticle"] | order(publishedAt desc) {
    _id, title, slug, excerpt, mainImage { asset->{ url } }, publishedAt, body
  }
`);

/* Conditional per-_type projection for the seoLandingPage `sections` array —
   each branch only fires for its matching block _type. */
const LANDING_SECTIONS_FIELDS = `
  sections[] {
    _key, _type,
    _type == "richTextBlock" => {
      eyebrow, heading, body
    },
    _type == "statementBannerBlock" => {
      "image": image.asset->url, lead, rest, body
    },
    _type == "imageBandBlock" => {
      title,
      "images": images[]{ _key, "src": asset->url, label },
      buttonLabel, buttonHref
    },
    _type == "featureCardsBlock" => {
      eyebrow, heading,
      "cards": cards[]{
        _key,
        "image": image.asset->url,
        title, description, location, builtForm, tags, button
      }
    },
    _type == "residencesBlock" => {
      eyebrow, heading1, heading2, allLabel, allHref,
      locationLabel, configLabel, viewLabel,
      "projects": projects[]->{
        "slug": slug.current,
        no, title, location, status, config, size,
        "heroImage": heroImage.asset->url,
        "sliderImage": sliderImage.asset->url
      }
    },
    _type == "categorizedCardGridBlock" => {
      eyebrow, heading, subheading, exploreLabel,
      "columns": columns[]{
        _key, categoryLabel,
        "cards": cards[]{
          _key, "image": image.asset->url, title, location, tagline, href
        }
      }
    },
    _type == "newsTeaserBlock" => {
      eyebrow, allLabel, allHref
    },
    _type == "contactFormBlock" => {
      eyebrow, heading1, heading2, lead, submitLabel
    }
  }
`;

export const SEO_LANDING_PAGE_SLUGS_QUERY = defineQuery(`
  *[_type == "seoLandingPage" && defined(slug.current)].slug.current
`);

/* Footer links — every landing page needs an internal link to be crawlable. */
export const SEO_LANDING_PAGE_LINKS_QUERY = defineQuery(`
  *[_type == "seoLandingPage" && defined(slug.current) && defined(title)] | order(title asc) {
    "slug": slug.current, title
  }
`);

export const SEO_LANDING_PAGE_BY_SLUG_QUERY = defineQuery(`
  *[_type == "seoLandingPage" && slug.current == $slug][0] {
    title,
    "slug": slug.current,
    targetKeyword,
    ${HERO_FIELDS},
    ${LANDING_SECTIONS_FIELDS},
    ${SEO_FIELDS}
  }
`);
