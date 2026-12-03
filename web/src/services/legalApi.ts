"use client";

import { apiRequest } from "./authApi";

/**
 * The Legal Centre, from the browser.
 *
 * The server-side reader lives in `legalContent.ts` and serves the public
 * pages. This one is for the places only the browser knows about: the signup
 * form, which has to name the documents that actually exist, and the prompt
 * that asks a signed-in account to agree to a version that has changed.
 *
 * Nothing here invents a document. Every function's empty result means "none
 * published", and the callers are written so that is a silent, correct state
 * rather than something to paper over.
 */

export type PublicLegalEntry = {
  slug: string;
  title: string;
  purpose: string;
  audience: "everyone" | "professionals" | "organisations";
  countrySpecific: boolean;
  requiresAcceptance: boolean;
  published: boolean;
  version: string | null;
  effectiveAt: string | null;
  appliesTo: string | null;
};

export type OutstandingAcceptance = {
  slug: string;
  title: string;
  version: string;
  effectiveAt: string;
  changeSummary: string | null;
  /** True where they agreed to an earlier version, so the ask can say so. */
  previouslyAccepted: boolean;
};

/**
 * The country this visitor is being served, as the routing proxy decided it.
 *
 * The path segment is authoritative - it is what the proxy rewrote - and the
 * cookie is the fallback. Returns undefined rather than guessing a country, so
 * a caller that cannot tell asks for the version that serves every market.
 */
export function readActiveCountry(): string | undefined {
  if (typeof window === "undefined") return undefined;

  const segment = window.location.pathname.split("/").filter(Boolean)[0] ?? "";
  if (/^[a-z]{2}$/i.test(segment)) {
    return segment.toUpperCase() === "UK" ? "GB" : segment.toUpperCase();
  }

  const cookie = document.cookie
    .split(";")
    .map((entry) => entry.trim())
    .find((entry) => entry.startsWith("swifthelp_country="))
    ?.split("=")[1];
  if (!cookie) return undefined;
  return cookie.toUpperCase() === "UK" ? "GB" : cookie.toUpperCase();
}

/**
 * Which legal documents are published, for a visitor who is not signed in.
 *
 * Returns an empty list on any failure. A signup form that cannot reach the
 * API must not claim the visitor is agreeing to documents it could not
 * confirm exist.
 */
export async function getPublicLegalDocuments(): Promise<PublicLegalEntry[]> {
  const country = readActiveCountry();
  const query = country ? `?country=${encodeURIComponent(country)}` : "";
  try {
    const index = await apiRequest<{ documents?: PublicLegalEntry[] }>(
      `/public/legal${query}`,
      { method: "GET" },
    );
    return Array.isArray(index?.documents) ? index.documents : [];
  } catch {
    return [];
  }
}

/** What this signed-in account has not agreed to at its current version. */
export async function getOutstandingAcceptances(): Promise<
  OutstandingAcceptance[]
> {
  const country = readActiveCountry();
  const query = country ? `?country=${encodeURIComponent(country)}` : "";
  const rows = await apiRequest<OutstandingAcceptance[]>(
    `/legal/acceptances/outstanding${query}`,
    { method: "GET", quietUnauthorized: true },
  );
  return Array.isArray(rows) ? rows : [];
}

/**
 * Records agreement to the version currently published.
 *
 * The version is resolved by the backend from what is actually live, never
 * sent from here: this is a record of what somebody agreed to, and a client
 * must not be able to decide what that was.
 */
export async function acceptLegalDocument(slug: string, context = "prompt") {
  return apiRequest<{ slug: string; version: string }>("/legal/acceptances", {
    method: "POST",
    body: JSON.stringify({ slug, country: readActiveCountry(), context }),
  });
}
