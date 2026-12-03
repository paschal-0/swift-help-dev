import { cookies, headers } from "next/headers";

/**
 * The Legal Centre, read on the server.
 *
 * Legal pages have to be in the HTML. A policy that appears a beat after the
 * page would not be in a saved copy, a print, or whatever a regulator's
 * crawler fetched, and those are the only readers who matter here.
 *
 * Nothing in this file invents content. Where a document has not been
 * published, every function says so and the page answers 404 - an acceptance
 * review was explicit that an empty page must never be presented as a final
 * policy.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:5000";

/**
 * Short, because a legal document taking effect on a date has to actually
 * take effect on it. A visitor is not well served by a cached old policy.
 */
const LEGAL_REVALIDATE_SECONDS = 60;

export type LegalAudience = "everyone" | "professionals" | "organisations";

export type LegalIndexEntry = {
  slug: string;
  title: string;
  purpose: string;
  audience: LegalAudience;
  countrySpecific: boolean;
  requiresAcceptance: boolean;
  published: boolean;
  version: string | null;
  effectiveAt: string | null;
  appliesTo: string | null;
};

export type LegalIndex = {
  country: string | null;
  documents: LegalIndexEntry[];
};

export type LegalDocument = {
  slug: string;
  title: string;
  purpose: string;
  audience: LegalAudience;
  published: true;
  version: string;
  effectiveAt: string;
  appliesTo: string;
  changeSummary: string | null;
  body: string;
  requiresAcceptance: boolean;
};

/**
 * The country this visitor is being served, as the routing proxy decided it.
 *
 * The proxy puts it in a header on the rewrite and in a cookie; the header is
 * the current request and the cookie is the fallback for a cached render.
 */
export async function getActiveCountry(): Promise<string | undefined> {
  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const fromHeader = headerStore.get("x-swifthelp-country");
  const fromCookie = cookieStore.get("swifthelp_country")?.value;
  const country = (fromHeader || fromCookie || "").trim();
  return country ? country.toUpperCase() : undefined;
}

export async function getLegalIndex(): Promise<LegalIndex> {
  const country = await getActiveCountry();
  try {
    const response = await fetch(legalUrl("", country), {
      next: { revalidate: LEGAL_REVALIDATE_SECONDS },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return { country: country ?? null, documents: [] };
    const body: unknown = await response.json();
    const payload = unwrap(body) as LegalIndex | null;
    return Array.isArray(payload?.documents)
      ? payload
      : { country: country ?? null, documents: [] };
  } catch {
    // The backend being unreachable must not take the Legal Centre's shape
    // with it. An empty index renders as "nothing published yet", which is
    // true from the page's point of view and never invents a policy.
    return { country: country ?? null, documents: [] };
  }
}

/** One document, or null where nothing is published for this country. */
export async function getLegalDocument(
  slug: string,
): Promise<LegalDocument | null> {
  const country = await getActiveCountry();
  try {
    const response = await fetch(legalUrl(`/${encodeURIComponent(slug)}`, country), {
      next: { revalidate: LEGAL_REVALIDATE_SECONDS },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    const payload = unwrap(await response.json()) as LegalDocument | null;
    if (!payload?.published || typeof payload.body !== "string") return null;
    return payload;
  } catch {
    return null;
  }
}

/** How an effective date is written on a legal page. */
export function formatEffectiveDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Which market's version a reader is looking at, said plainly. */
export function describeScope(appliesTo: string | null) {
  if (!appliesTo || appliesTo === "ALL") return "All countries";
  if (appliesTo === "GB") return "United Kingdom";
  if (appliesTo === "NG") return "Nigeria";
  return appliesTo;
}

function legalUrl(path: string, country?: string) {
  const query = country ? `?country=${encodeURIComponent(country)}` : "";
  return `${API_BASE_URL}/public/legal${path}${query}`;
}

function unwrap(body: unknown): unknown {
  if (body && typeof body === "object" && "data" in body) {
    return (body as { data: unknown }).data;
  }
  return body;
}
