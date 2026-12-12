import type {MetadataRoute} from 'next';
import {resolvePublicUrl} from '@/lib/site-config';

export const dynamic = 'force-static';

/**
 * Generates `robots.txt` at build time for static export (`output: 'export'`).
 *
 * - Uses standard directives only (removes non-standard `Host` and unused `/api/` rule).
 * - Includes the absolute `Sitemap:` directive only when a valid public site
 *   origin is configured in `lib/site-config.ts`.
 */
export default function robots(): MetadataRoute.Robots {
  const sitemapUrl = resolvePublicUrl('/sitemap.xml');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
    ],
    ...(sitemapUrl ? {sitemap: sitemapUrl} : {}),
  };
}
