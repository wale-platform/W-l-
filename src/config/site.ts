/**
 * Single source of truth for brand copy, navigation, and public metadata.
 * Pages import from here rather than hardcoding strings, so a wording or
 * URL change lands in one place.
 */

export const siteConfig = {
  name: "WALE Housing",
  shortName: "WALE",
  tagline: "Find your home with no hassle.",
  description:
    "Verified student housing and reliable shortlets across Nigeria. Search trusted listings near your university, compare real prices, book short stays, and arrange inspections without agent runaround.",
  // `||`, not `??`: an empty NEXT_PUBLIC_SITE_URL= line must fall back too.
  // Trailing slashes are trimmed so `${url}/path` never doubles up.
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://waleonline.com.ng").replace(/\/+$/, ""),
  locale: "en_NG",
  contact: {
    email: "build.waleplartform@gmail.com",
    phone: "+234 800 000 0000",
    address: "Ilorin, Kwara State, Nigeria",
  },
  socials: {
    twitter: "https://twitter.com/walehousing",
    instagram: "https://instagram.com/walehousing",
    linkedin: "https://linkedin.com/company/walehousing",
  },
} as const;

export const mainNav = [
  { label: "Home", href: "/" },
  { label: "Browse homes", href: "/properties" },
  { label: "Shortlets", href: "/shortlets" },
  { label: "AI Match", href: "/match" },
  { label: "Map search", href: "/map" },
] as const;

export const footerNav = [
  {
    heading: "Platform",
    links: [
      { label: "Browse homes", href: "/properties" },
      { label: "Reliable shortlets", href: "/shortlets" },
      { label: "AI Match", href: "/match" },
      { label: "Search the map", href: "/map" },
      { label: "List your property", href: "/signup" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About WALE", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "FAQ", href: "/faq" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { label: "Terms of service", href: "/terms" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Report a listing", href: "/contact?topic=report" },
    ],
  },
] as const;

/**
 * Universities WALE currently has catchment coverage for. Drives the
 * university filter and the coverage section on the home page.
 */
export const universities = [
  { id: "unilorin", name: "University of Ilorin", short: "UNILORIN", city: "Ilorin" },
  { id: "alhikmah", name: "Al Hikmah University", short: "AL-HIKMAH", city: "Ilorin" },
  { id: "kwasu", name: "Kwara State University", short: "KWASU", city: "Malete" },
  { id: "tau", name: "Thomas Adewumi University", short: "TAU", city: "Oko" },
  { id: "unilag", name: "University of Lagos", short: "UNILAG", city: "Lagos" },
  { id: "ui", name: "University of Ibadan", short: "UI", city: "Ibadan" },
  { id: "oau", name: "Obafemi Awolowo University", short: "OAU", city: "Ile-Ife" },
  { id: "abu", name: "Ahmadu Bello University", short: "ABU", city: "Zaria" },
] as const;

export type UniversityId = (typeof universities)[number]["id"];
