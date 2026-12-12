/**
 * Genustride Learn — Centralized Public Site & Contact Configuration
 *
 * Single source of truth for resolving the public site origin and optional
 * public contact email across metadata, canonical tags, Open Graph tags,
 * JSON-LD structured data, sitemap.xml, robots.txt, and the contact page.
 *
 * ============================================================================
 * BUILD-TIME vs. RUNTIME EVALUATION (Next.js Static Export + Cloudflare Pages)
 * ============================================================================
 * Because production builds use Next.js static export (`output: 'export'`),
 * HTML metadata, canonical URLs, JSON-LD, `sitemap.xml`, and `robots.txt`
 * are generated at BUILD TIME:
 *
 * 1. `NEXT_PUBLIC_SITE_URL` (Build-time & inlined for browser if referenced)
 *    - Explicit canonical public origin (e.g., `https://genustride-learn.pages.dev`
 *      or a future custom domain). Always takes highest precedence.
 * 2. `CF_PAGES_URL` (Build-time only — server/Node build environment)
 *    - Automatically injected by Cloudflare Pages during builds. Never exposed
 *      to client-side browser bundles.
 * 3. `APP_URL` (Build-time / server-side fallback only)
 *    - Fallback for local development or hosted preview environments. Never
 *      exposed to client-side browser bundles.
 * 4. `NEXT_PUBLIC_CONTACT_EMAIL` (Build-time & available in client components)
 *    - Optional confirmed public contact email address for `/contact` mailto links.
 *
 * IMPORTANT FOR CUSTOM DOMAIN MIGRATION:
 * Changing the configured domain requires updating `NEXT_PUBLIC_SITE_URL` in
 * Cloudflare Pages environment variables and triggering a fresh deployment build.
 */

export const SITE_NAME = 'Genustride Learn';

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

const EMAIL_VALIDATION_REGEX =
  /^[^\s@<>()[\]\\,;:"']+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/**
 * Validates and normalizes a raw URL candidate into a clean origin string
 * (`protocol://host[:port]`) with no trailing slash, query string, hash,
 * or accidental path segments.
 *
 * - Rejects non-HTTP(S) schemes and malformed values (such as placeholder text).
 * - Upgrades `http:` to `https:` in production for non-localhost hosts.
 */
export function normalizeSiteOrigin(raw?: string | null): string | null {
  if (!raw) return null;

  const trimmed = raw.trim().replace(/^["']|["']$/g, '').trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null;
  }

  if (!parsed.hostname) {
    return null;
  }

  const isLocalHost = LOCAL_HOSTNAMES.has(parsed.hostname.toLowerCase());
  const isProduction = process.env.NODE_ENV === 'production';

  if (parsed.protocol === 'http:' && isProduction && !isLocalHost) {
    parsed.protocol = 'https:';
  }

  return parsed.origin.replace(/\/+$/, '');
}

/**
 * Resolves the canonical public site origin using the strict precedence order:
 * 1. `NEXT_PUBLIC_SITE_URL`
 * 2. `CF_PAGES_URL` (build-time Cloudflare Pages URL, server-only)
 * 3. `APP_URL` (build-time / dev fallback, server-only)
 * 4. `null` when none is configured or valid (never invents an unowned domain)
 */
export function getPublicSiteOrigin(): string | null {
  const isServer = typeof window === 'undefined';

  const candidates: Array<string | undefined> = [
    process.env.NEXT_PUBLIC_SITE_URL,
    isServer ? process.env.CF_PAGES_URL : undefined,
    isServer ? process.env.APP_URL : undefined,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeSiteOrigin(candidate);
    if (normalized) {
      return normalized;
    }
  }

  return null;
}

/**
 * Normalizes an internal route path to a clean root-relative format:
 * - Ensures a single leading slash (`/`)
 * - Collapses duplicated slashes
 * - Removes trailing slashes except for the root path `/`
 */
export function normalizeRoutePath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const collapsed = withLeadingSlash.replace(/\/{2,}/g, '/');
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, '') : '/';
}

/**
 * Resolves a route path into a clean absolute public URL using the configured
 * site origin. Returns `null` if no valid public site origin is configured.
 */
export function resolvePublicUrl(path = '/'): string | null {
  const origin = getPublicSiteOrigin();
  if (!origin) return null;

  const normalizedPath = normalizeRoutePath(path);
  return normalizedPath === '/' ? origin : `${origin}${normalizedPath}`;
}

/**
 * Returns a `URL` instance for Next.js `metadataBase` when a valid public site
 * origin is configured, or `undefined` when no origin is available.
 */
export function getMetadataBase(): URL | undefined {
  const origin = getPublicSiteOrigin();
  if (!origin) return undefined;

  try {
    return new URL(origin);
  } catch {
    return undefined;
  }
}

/**
 * Resolves the optional confirmed public contact email address from
 * `NEXT_PUBLIC_CONTACT_EMAIL`. Returns `null` if unset or invalid so the UI
 * never displays an unconfirmed or broken `mailto:` link.
 */
export function getPublicContactEmail(): string | null {
  const raw = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  if (!raw) return null;

  const trimmed = raw.trim().replace(/^["']|["']$/g, '').trim();
  if (!trimmed || trimmed.length > 254) return null;

  // Guard against accidental newline / header injection characters
  if (/[\r\n]/.test(trimmed)) return null;

  if (!EMAIL_VALIDATION_REGEX.test(trimmed)) return null;

  return trimmed;
}
