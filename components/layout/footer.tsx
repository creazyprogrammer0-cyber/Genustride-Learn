'use client';

import React, {useState, useEffect} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {X, ShieldCheck, FileText} from 'lucide-react';
import {SUBJECT_CATEGORIES, LEARNING_STAGES} from '@/lib/design-tokens';
import {Button} from '@/components/ui/button';
import {KickerLabel} from '@/components/ui/badge-label';

export interface FooterProps {
  onSelectSection?: (sectionId: string, label?: string) => void;
}

type InfoModalType = 'privacy' | 'terms' | null;

const COPYRIGHT_BASE_YEAR = 2026;

export function Footer({onSelectSection}: FooterProps) {
  const router = useRouter();
  const [activeInfoModal, setActiveInfoModal] = useState<InfoModalType>(null);
  const [copyrightYear, setCopyrightYear] =
    useState<number>(COPYRIGHT_BASE_YEAR);

  // Keep SSR and initial client hydration deterministic, then sync to the
  // browser's current year post-hydration if the calendar year advances.
  useEffect(() => {
    const currentYear = new Date().getFullYear();
    if (currentYear === COPYRIGHT_BASE_YEAR) return;
    const rafId = window.requestAnimationFrame(() => {
      setCopyrightYear(currentYear);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!activeInfoModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveInfoModal(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeInfoModal]);

  const handleSectionGo = (sectionId: string, label: string) => {
    if (onSelectSection) {
      onSelectSection(sectionId, label);
    } else {
      router.push(`/#${sectionId}`);
    }
  };

  return (
    <>
      <footer className="bg-white border-t border-[#E6EBF2] text-[#17243B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
            {/* Brand Identity & Philosophy */}
            <div className="lg:col-span-4 space-y-4">
              <Link
                href="/"
                className="inline-block text-xl font-extrabold tracking-tight text-[#17243B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] rounded-xs"
              >
                Genustride Learn
              </Link>
              <p className="text-sm text-[#64748B] leading-relaxed max-w-sm">
                &ldquo;Don&apos;t just learn what it is. Understand why it
                matters, how it works, and what you can do with it.&rdquo;
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                {LEARNING_STAGES.map((stage, idx) => (
                  <React.Fragment key={stage.id}>
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-[#315BE8]">
                        →
                      </span>
                    )}
                    <span className="font-medium text-[#17243B]">
                      {stage.label}
                    </span>
                  </React.Fragment>
                ))}
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#315BE8]">
                <Link href="/about" className="hover:underline">
                  About Us
                </Link>
                <span aria-hidden="true" className="text-[#CBD5E1]">
                  ·
                </span>
                <Link
                  href="/for-parents-and-educators"
                  className="hover:underline"
                >
                  Parents & Educators
                </Link>
                <span aria-hidden="true" className="text-[#CBD5E1]">
                  ·
                </span>
                <Link href="/contact" className="hover:underline">
                  Contact
                </Link>
              </div>
            </div>

            {/* Column 1: Explore */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-xs font-semibold text-[#17243B] tracking-wide">
                Explore
              </h3>
              <ul className="space-y-2.5 text-sm text-[#64748B]">
                <li>
                  <Link
                    href="/learn"
                    className="hover:text-[#315BE8] transition-colors block font-medium text-[#17243B]"
                  >
                    Explore Learning Hub
                  </Link>
                </li>
                {SUBJECT_CATEGORIES.map((subject) => (
                  <li key={subject.slug}>
                    <Link
                      href={subject.route}
                      className="hover:text-[#315BE8] transition-colors block"
                    >
                      {subject.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: About & Approach */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-xs font-semibold text-[#17243B] tracking-wide">
                About
              </h3>
              <ul className="space-y-2.5 text-sm text-[#64748B]">
                <li>
                  <Link
                    href="/about"
                    className="hover:text-[#315BE8] transition-colors block font-medium text-[#17243B]"
                  >
                    About Genustride Learn
                  </Link>
                </li>
                <li>
                  <Link
                    href="/how-it-works"
                    className="hover:text-[#315BE8] transition-colors block"
                  >
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link
                    href="/for-parents-and-educators"
                    className="hover:text-[#315BE8] transition-colors block"
                  >
                    Parents & Educators
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      handleSectionGo(
                        'vision-bangladesh',
                        'Our Vision for Bangladesh'
                      )
                    }
                    className="hover:text-[#315BE8] transition-colors text-left"
                  >
                    Vision for Bangladesh
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Learning Resources */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-xs font-semibold text-[#17243B] tracking-wide">
                Learning Resources
              </h3>
              <ul className="space-y-2.5 text-sm text-[#64748B]">
                <li>
                  <Link
                    href="/resources"
                    className="hover:text-[#315BE8] transition-colors block font-medium text-[#17243B]"
                  >
                    All Articles & Guides
                  </Link>
                </li>
                <li>
                  <Link
                    href="/projects"
                    className="hover:text-[#315BE8] transition-colors block"
                  >
                    Experiments & Projects
                  </Link>
                </li>
                <li>
                  <Link
                    href="/resources/why-voltage-is-pressure-not-flow"
                    className="hover:text-[#315BE8] transition-colors block"
                  >
                    Concept Explainers
                  </Link>
                </li>
                <li>
                  <Link
                    href="/resources/how-to-read-any-equation-like-a-sentence"
                    className="hover:text-[#315BE8] transition-colors block"
                  >
                    Mathematics Explained
                  </Link>
                </li>
                <li>
                  <Link
                    href="/resources/four-questions-that-replace-rote-memorization"
                    className="hover:text-[#315BE8] transition-colors block"
                  >
                    Practical Study Guides
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: Contact & Information (Privacy Policy, Terms of Use, Contact) */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-xs font-semibold text-[#17243B] tracking-wide">
                Contact & Legal
              </h3>
              <ul className="space-y-2.5 text-sm text-[#64748B]">
                <li>
                  <Link
                    href="/contact"
                    className="hover:text-[#315BE8] transition-colors block font-medium text-[#17243B]"
                  >
                    Contact Page
                  </Link>
                </li>
                <li>
                  <Link
                    href="/for-parents-and-educators"
                    className="hover:text-[#315BE8] transition-colors block"
                  >
                    For Parents & Educators
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('privacy')}
                    className="hover:text-[#315BE8] transition-colors text-left"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('terms')}
                    className="hover:text-[#315BE8] transition-colors text-left"
                  >
                    Terms of Use
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="mt-12 pt-6 border-t border-[#E6EBF2] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B]">
            <p>
              © {copyrightYear} Genustride Learn. Concept-driven practical
              education.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/about"
                className="hover:text-[#315BE8] transition-colors"
              >
                About
              </Link>
              <span aria-hidden="true">·</span>
              <Link
                href="/resources"
                className="hover:text-[#315BE8] transition-colors"
              >
                Learning Resources
              </Link>
              <span aria-hidden="true">·</span>
              <Link
                href="/for-parents-and-educators"
                className="hover:text-[#315BE8] transition-colors"
              >
                Parents & Educators
              </Link>
              <span aria-hidden="true">·</span>
              <Link
                href="/contact"
                className="hover:text-[#315BE8] transition-colors"
              >
                Contact
              </Link>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setActiveInfoModal('privacy')}
                className="hover:text-[#315BE8] transition-colors"
              >
                Privacy Policy
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setActiveInfoModal('terms')}
                className="hover:text-[#315BE8] transition-colors"
              >
                Terms of Use
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Accessible Modal for Privacy Policy & Terms of Use */}
      {activeInfoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17243B]/40 backdrop-blur-xs"
          onClick={() => setActiveInfoModal(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-white border border-[#E6EBF2] p-6 sm:p-8 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E6EBF2] pb-4">
              <div className="space-y-1">
                <KickerLabel
                  label={
                    activeInfoModal === 'privacy'
                      ? 'PRIVACY POLICY'
                      : 'TERMS OF USE'
                  }
                  tone="primary"
                />
                <h2 className="text-xl font-bold text-[#17243B] flex items-center gap-2">
                  {activeInfoModal === 'privacy' && (
                    <>
                      <ShieldCheck className="w-5 h-5 text-[#315BE8]" />
                      <span>Privacy Policy</span>
                    </>
                  )}
                  {activeInfoModal === 'terms' && (
                    <>
                      <FileText className="w-5 h-5 text-[#315BE8]" />
                      <span>Terms of Use</span>
                    </>
                  )}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setActiveInfoModal(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E6EBF2] flex items-center justify-center text-[#64748B] hover:text-[#17243B] hover:bg-[#F6F9FF] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeInfoModal === 'privacy' && (
              <div className="space-y-3 text-sm text-[#64748B] leading-relaxed">
                <p className="text-[#17243B] font-medium">
                  Genustride Learn respects learner privacy and is committed to
                  transparent, minimal data practices.
                </p>
                <p>
                  <strong className="text-[#17243B]">
                    Public Learning Access:
                  </strong>{' '}
                  Our public concept guides, subject exploration pages, and
                  experiment frameworks can be browsed freely without mandatory
                  account registration.
                </p>
                <p>
                  <strong className="text-[#17243B]">
                    Contact Inquiries:
                  </strong>{' '}
                  Our Contact page validates and formats your inquiry locally in
                  your browser without an automated background server. Any
                  details you choose to share through your email app or our
                  official channels are used strictly to respond to your
                  educational or partnership inquiry. We never sell learner data
                  to third parties.
                </p>
              </div>
            )}

            {activeInfoModal === 'terms' && (
              <div className="space-y-3 text-sm text-[#64748B] leading-relaxed">
                <p className="text-[#17243B] font-medium">
                  By using Genustride Learn, you agree to engage with our
                  educational materials responsibly and safely.
                </p>
                <p>
                  <strong className="text-[#17243B]">
                    Educational Purpose & Safety:
                  </strong>{' '}
                  All hands-on observations, experiments, and practical project
                  guides are designed for educational understanding. Learners
                  conducting physical or chemical experiments should follow
                  standard laboratory safety precautions and appropriate
                  supervision.
                </p>
                <p>
                  <strong className="text-[#17243B]">
                    Intellectual Property:
                  </strong>{' '}
                  Learners and educators are encouraged to use our conceptual
                  frameworks (Understand → Explore → Apply → Create) in
                  classrooms and personal study with attribution to Genustride
                  Learn.
                </p>
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-[#E6EBF2]">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setActiveInfoModal(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
