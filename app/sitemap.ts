import type {MetadataRoute} from 'next';
import {getPublicSiteOrigin, resolvePublicUrl} from '@/lib/site-config';
import {SUBJECTS_DATA} from '@/lib/content-data';
import {PROJECTS_DATA} from '@/lib/projects-data';
import {RESOURCE_ARTICLES} from '@/lib/resources-data';

export const dynamic = 'force-static';

/**
 * Generates `sitemap.xml` at build time for static export (`output: 'export'`).
 *
 * Uses the centralized public origin from `lib/site-config.ts`. If no valid
 * public origin is configured during the build, returns an empty sitemap rather
 * than emitting malformed relative URLs or an unowned domain.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const siteOrigin = getPublicSiteOrigin();
  if (!siteOrigin) {
    return [];
  }

  const lastModified = new Date();

  const buildEntry = (
    path: string,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: number
  ): MetadataRoute.Sitemap[number] | null => {
    const url = resolvePublicUrl(path);
    if (!url) return null;
    return {
      url,
      lastModified,
      changeFrequency,
      priority,
    };
  };

  const staticRoutes = [
    buildEntry('/', 'weekly', 1.0),
    buildEntry('/learn', 'weekly', 0.9),
    buildEntry('/how-it-works', 'monthly', 0.85),
    buildEntry('/projects', 'weekly', 0.9),
    buildEntry('/resources', 'weekly', 0.85),
    buildEntry('/about', 'monthly', 0.8),
    buildEntry('/for-parents-and-educators', 'monthly', 0.8),
    buildEntry('/contact', 'monthly', 0.7),
  ];

  const subjectRoutes = Object.values(SUBJECTS_DATA).map((subject) =>
    buildEntry(`/learn/${subject.slug}`, 'weekly', 0.85)
  );

  const projectRoutes = PROJECTS_DATA.map((project) =>
    buildEntry(`/projects/${project.slug}`, 'monthly', 0.8)
  );

  const articleRoutes = RESOURCE_ARTICLES.map((article) =>
    buildEntry(`/resources/${article.slug}`, 'monthly', 0.8)
  );

  return [
    ...staticRoutes,
    ...subjectRoutes,
    ...projectRoutes,
    ...articleRoutes,
  ].filter(
    (entry): entry is MetadataRoute.Sitemap[number] => entry !== null
  );
}
