/**
 * Site settings the business can change without a deployment.
 *
 * Read on the server, during the render, rather than in the browser after it.
 * The footer is on every public page: fetching this client-side would mean an
 * extra request per page and a visible flicker as four icons appeared a beat
 * after everything else.
 *
 * Deliberately not imported from `authApi`, which is a client module: this
 * runs in the Next.js server process, where there is no session, no cookie and
 * nothing to refresh. It asks an endpoint that requires none of those.
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:5000";

export type SocialLink = {
  platform: "linkedin" | "facebook" | "instagram" | "x";
  label: string;
  url: string;
};

/** How long a footer may be stale. Social accounts change rarely. */
const SOCIAL_LINKS_REVALIDATE_SECONDS = 300;

/**
 * The social accounts to link to, or none.
 *
 * Every failure - the backend being down, a timeout, a response that is not
 * what we expect - returns an empty list. A site must render its footer when
 * the API does not answer, and the honest fallback for "we could not find out
 * which accounts exist" is to link to none, never to the four dead `#` anchors
 * this replaced.
 */
export async function getSocialLinks(): Promise<SocialLink[]> {
  try {
    const response = await fetch(`${API_BASE_URL}/public/site/social-links`, {
      next: { revalidate: SOCIAL_LINKS_REVALIDATE_SECONDS },
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return [];

    const body: unknown = await response.json();
    return readSocialLinks(body);
  } catch {
    return [];
  }
}

const PLATFORMS = new Set(["linkedin", "facebook", "instagram", "x"]);

function readSocialLinks(body: unknown): SocialLink[] {
  const payload = unwrap(body);
  const links = (payload as { socialLinks?: unknown } | null)?.socialLinks;
  if (!Array.isArray(links)) return [];

  return links.flatMap((entry): SocialLink[] => {
    if (!entry || typeof entry !== "object") return [];
    const { platform, label, url } = entry as Record<string, unknown>;
    if (typeof platform !== "string" || !PLATFORMS.has(platform)) return [];
    if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return [];
    return [
      {
        platform: platform as SocialLink["platform"],
        label: typeof label === "string" && label ? label : platform,
        url,
      },
    ];
  });
}

/** The API wraps every response in `{ success, data }`. */
function unwrap(body: unknown): unknown {
  if (body && typeof body === "object" && "data" in body) {
    return (body as { data: unknown }).data;
  }
  return body;
}
