import type {Metadata} from 'next';
import {buildPageMetadata} from '@/lib/seo';
import {VERIFIED_PHOTOGRAPHY_INVENTORY} from '@/lib/photography-inventory';

export const metadata: Metadata = buildPageMetadata({
  title: 'Explore Learning — 6 Core STEM Disciplines for Ages 8–16 | Genustride Learn',
  description:
    'Explore Physics, Mathematics, Chemistry, Biology & Life Science, Technology & Computing, and Engineering & Innovation through conceptual explanations, real-world examples, and practical experiments for Explorer (8–10), Discoverer (11–13), and Innovator (14–16) learners.',
  path: '/learn',
  imageUrl: VERIFIED_PHOTOGRAPHY_INVENTORY.learnRealWorldElectronics.url,
  imageAlt: VERIFIED_PHOTOGRAPHY_INVENTORY.learnRealWorldElectronics.alt,
});

export default function LearnLayout({children}: {children: React.ReactNode}) {
  return <>{children}</>;
}
