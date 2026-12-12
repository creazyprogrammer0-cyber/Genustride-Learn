import type {Metadata} from 'next';
import {VERIFIED_PHOTOGRAPHY_INVENTORY} from './photography-inventory';
import {
  SITE_NAME,
  getPublicSiteOrigin,
  resolvePublicUrl,
} from './site-config';
import type {SubjectPageContent} from './content-data';
import type {ProjectDetailData} from './projects-data';
import type {ResourceArticleData} from './resources-data';

export {SITE_NAME, getPublicSiteOrigin};

/**
 * Backward-compatible alias returning the configured public site origin or
 * `null` when no valid origin is configured in the environment.
 */
export function getSiteUrl(): string | null {
  return getPublicSiteOrigin();
}

const JSON_LD_ESCAPE_MAP: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

/**
 * Safely serializes a Schema.org JSON-LD object for embedding inside a
 * `<script type="application/ld+json">` tag.
 *
 * Escapes HTML-sensitive characters (`<`, `>`, `&`) and Unicode line
 * separators (`\u2028`, `\u2029`) using valid JSON Unicode escapes so
 * serialized content cannot break out of the enclosing `<script>` element
 * (for example via `</script>` or `<!--`) while remaining valid JSON-LD.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(
    /[<>&\u2028\u2029]/g,
    (char) => JSON_LD_ESCAPE_MAP[char] ?? char
  );
}

export interface PageSeoConfig {
  title: string;
  description: string;
  path: string;
  imageUrl?: string;
  imageAlt?: string;
  type?: 'website' | 'article';
}

/**
 * Builds complete, unique Next.js Metadata for any static or dynamic route,
 * including canonical URLs, Open Graph social cards, and Twitter/X cards.
 *
 * When a public site origin is configured (`NEXT_PUBLIC_SITE_URL`,
 * `CF_PAGES_URL`, or `APP_URL`), absolute `alternates.canonical` and
 * `openGraph.url` values are emitted. When no origin is configured, those
 * absolute URL fields are omitted rather than pointing to an unowned domain.
 */
export function buildPageMetadata({
  title,
  description,
  path,
  imageUrl = VERIFIED_PHOTOGRAPHY_INVENTORY.homeHero.url,
  imageAlt = VERIFIED_PHOTOGRAPHY_INVENTORY.homeHero.alt,
  type = 'website',
}: PageSeoConfig): Metadata {
  const canonicalUrl = resolvePublicUrl(path);

  return {
    title,
    description,
    ...(canonicalUrl
      ? {
          alternates: {
            canonical: canonicalUrl,
          },
        }
      : {}),
    openGraph: {
      title,
      description,
      ...(canonicalUrl ? {url: canonicalUrl} : {}),
      siteName: SITE_NAME,
      locale: 'en_US',
      type,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 675,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

/**
 * Genuine Organization + WebSite Schema.org JSON-LD.
 * Contains no fake ratings, reviews, course credentials, or unverified claims.
 * Uses the configured public origin for `url` and `@id` when available, and
 * omits absolute domain references when no origin is configured.
 */
export function buildWebsiteJsonLd() {
  const siteUrl = getPublicSiteOrigin();
  const orgId = siteUrl ? `${siteUrl}/#organization` : '#organization';
  const websiteId = siteUrl ? `${siteUrl}/#website` : '#website';

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'EducationalOrganization',
        '@id': orgId,
        name: SITE_NAME,
        ...(siteUrl ? {url: siteUrl} : {}),
        description:
          'Concept-driven practical online learning platform connecting academic subjects with real-world understanding, experiments, and creation.',
        areaServed: 'BD',
        knowsAbout: [
          'Mathematics',
          'Physics',
          'Chemistry',
          'Biology',
          'Technology',
          'Engineering',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': websiteId,
        ...(siteUrl ? {url: siteUrl} : {}),
        name: SITE_NAME,
        description:
          "Don't just learn what it is. Understand why it matters, how it works, and what you can do with it.",
        publisher: {
          '@id': orgId,
        },
        inLanguage: 'en',
      },
    ],
  };
}

/**
 * Genuine BreadcrumbList + CollectionPage JSON-LD for Subject Landing Pages (/learn/[subject]).
 */
export function buildSubjectJsonLd(subject: SubjectPageContent) {
  const siteUrl = getPublicSiteOrigin();
  const learnUrl = resolvePublicUrl('/learn');
  const subjectUrl = resolvePublicUrl(`/learn/${subject.slug}`);

  const graph: Record<string, unknown>[] = [];

  if (siteUrl && learnUrl && subjectUrl) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: siteUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Explore Learning',
          item: learnUrl,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: subject.title,
          item: subjectUrl,
        },
      ],
    });
  }

  graph.push({
    '@type': 'CollectionPage',
    ...(subjectUrl ? {'@id': subjectUrl, url: subjectUrl} : {}),
    name: `${subject.title} — ${subject.heroHeadline} | ${SITE_NAME}`,
    description: subject.shortDescription,
    isPartOf: {
      '@id': siteUrl ? `${siteUrl}/#website` : '#website',
    },
    about: {
      '@type': 'Thing',
      name: subject.title,
      description: subject.shortDescription,
    },
    inLanguage: 'en',
  });

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/**
 * Genuine BreadcrumbList + HowTo JSON-LD for Hands-On Experiment Guides (/projects/[project-slug]).
 * Uses only the real materials and step-by-step procedures present on the page.
 */
export function buildProjectHowToJsonLd(project: ProjectDetailData) {
  const siteUrl = getPublicSiteOrigin();
  const projectsUrl = resolvePublicUrl('/projects');
  const projectUrl = resolvePublicUrl(`/projects/${project.slug}`);

  const graph: Record<string, unknown>[] = [];

  if (siteUrl && projectsUrl && projectUrl) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: siteUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Experiments & Projects',
          item: projectsUrl,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: project.title,
          item: projectUrl,
        },
      ],
    });
  }

  graph.push({
    '@type': 'HowTo',
    ...(projectUrl ? {'@id': projectUrl, url: projectUrl} : {}),
    name: project.title,
    description: project.subtitle,
    image: project.imageSrc,
    supply: project.requiredMaterials.map((item) => ({
      '@type': 'HowToSupply',
      name: `${item.name} (${item.quantity})`,
    })),
    step: project.stepByStepProcedure.map((step) => ({
      '@type': 'HowToStep',
      position: step.stepNumber,
      name: step.title,
      text: step.instruction,
    })),
    inLanguage: 'en',
  });

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/**
 * Genuine BreadcrumbList + Article JSON-LD for Resource Articles (/resources/[article-slug]).
 */
export function buildArticleJsonLd(article: ResourceArticleData) {
  const siteUrl = getPublicSiteOrigin();
  const resourcesUrl = resolvePublicUrl('/resources');
  const articleUrl = resolvePublicUrl(`/resources/${article.slug}`);

  const graph: Record<string, unknown>[] = [];

  if (siteUrl && resourcesUrl && articleUrl) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: siteUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Learning Resources',
          item: resourcesUrl,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: article.title,
          item: articleUrl,
        },
      ],
    });
  }

  graph.push({
    '@type': 'Article',
    ...(articleUrl ? {'@id': articleUrl} : {}),
    headline: article.title,
    description: article.subtitle,
    image: [article.imageSrc],
    articleSection: article.category,
    about: {
      '@type': 'Thing',
      name: article.subjectLabel,
    },
    author: {
      '@type': 'Organization',
      name: SITE_NAME,
      ...(siteUrl ? {url: siteUrl} : {}),
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      ...(siteUrl ? {url: siteUrl} : {}),
    },
    ...(articleUrl
      ? {
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': articleUrl,
          },
        }
      : {}),
    inLanguage: 'en',
  });

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

/**
 * Genuine FAQPage JSON-LD for /for-parents-and-educators using only the visible FAQs on the page.
 */
export function buildParentsFaqJsonLd(
  faqs: {question: string; answer: string}[]
) {
  const siteUrl = getPublicSiteOrigin();
  const pageUrl = resolvePublicUrl('/for-parents-and-educators');

  const graph: Record<string, unknown>[] = [];

  if (siteUrl && pageUrl) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: siteUrl,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'For Parents & Educators',
          item: pageUrl,
        },
      ],
    });
  }

  graph.push({
    '@type': 'FAQPage',
    ...(pageUrl ? {'@id': pageUrl, url: pageUrl} : {}),
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  });

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
