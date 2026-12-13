'use client';

import React, {useMemo, useState} from 'react';
import Link from 'next/link';
import {ArrowRight, Compass, RotateCcw} from 'lucide-react';
import {
  Button,
  KickerLabel,
  MetadataRow,
  SectionHeading,
  SubjectCategorySlug,
} from '@/components/design-system';

import {
  formatAgeGroupsLabel,
  getLaunchAgeGroups,
  getLaunchDisciplines,
  isAgeGroupMatch,
  type AgeGroupId,
} from '@/lib/learning-taxonomy';

export interface ExploreFeaturedTopicItem {
  readonly id: string;
  readonly subjectSlug: SubjectCategorySlug;
  readonly subjectName: string;
  readonly topicCategory: string;
  readonly ageGroups: readonly AgeGroupId[];
  readonly primaryAgeGroup: AgeGroupId;
  readonly title: string;
  readonly whyItMatters: string;
  readonly coreQuestion: string;
}

const SUBJECT_FILTER_TABS: readonly {
  readonly slug: SubjectCategorySlug | 'all';
  readonly label: string;
}[] = [
  {slug: 'all', label: 'All Disciplines'},
  ...getLaunchDisciplines().map((discipline) => ({
    slug: discipline.slug,
    label: discipline.name,
  })),
];

const AGE_GROUP_FILTER_TABS: readonly {
  readonly id: AgeGroupId | 'all';
  readonly label: string;
}[] = [
  {id: 'all', label: 'All Ages (8–16)'},
  ...getLaunchAgeGroups().map((group) => ({
    id: group.id,
    label: `${group.label} (${group.shortRange})`,
  })),
];

export function ExploreFeaturedTopicsFilter({
  topics,
}: {
  topics: readonly ExploreFeaturedTopicItem[];
}) {
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<
    SubjectCategorySlug | 'all'
  >('all');
  const [selectedAgeGroupFilter, setSelectedAgeGroupFilter] = useState<
    AgeGroupId | 'all'
  >('all');

  const filteredTopics = useMemo(
    () =>
      topics.filter((topic) => {
        const matchesSubject =
          selectedSubjectFilter === 'all' ||
          topic.subjectSlug === selectedSubjectFilter;
        const matchesAge = isAgeGroupMatch(
          topic.ageGroups,
          selectedAgeGroupFilter
        );
        return matchesSubject && matchesAge;
      }),
    [selectedSubjectFilter, selectedAgeGroupFilter, topics]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-6 border-b border-[#E6EBF2] pb-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <SectionHeading
            index="03"
            kicker="Featured Topics"
            title="Big Questions That Build Real Understanding."
            description="Start with a single question that challenges everyday assumptions and reveals how foundational ideas actually work—filtered by STEM discipline or age group."
          />

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter featured topics by age group"
          >
            {AGE_GROUP_FILTER_TABS.map((tab) => {
              const isActive = selectedAgeGroupFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedAgeGroupFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A6A0] ${
                    isActive
                      ? 'bg-[#16A6A0] text-white shadow-2xs'
                      : 'border border-[#E6EBF2] bg-white text-[#64748B] hover:border-[#16A6A0]/50 hover:text-[#17243B]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter featured topics by STEM discipline"
        >
          {SUBJECT_FILTER_TABS.map((tab) => {
            const isActive = selectedSubjectFilter === tab.slug;
            return (
              <button
                key={tab.slug}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedSubjectFilter(tab.slug)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                  isActive
                    ? 'bg-[#17243B] text-white shadow-2xs'
                    : 'border border-[#E6EBF2] bg-[#F6F9FF] text-[#64748B] hover:border-[#315BE8]/40 hover:text-[#17243B]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* EDITORIAL TOPIC INDEX LEDGER */}
      <div className="divide-y divide-[#E6EBF2] border-b border-[#E6EBF2]">
        {filteredTopics.map((topic, index) => (
          <Link
            key={topic.id}
            href={`/learn/${topic.subjectSlug}`}
            aria-label={`${topic.title} — ${topic.subjectName} (${topic.coreQuestion})`}
            className="group grid grid-cols-1 gap-4 py-7 transition-colors hover:bg-[#F6F9FF]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] sm:px-4 md:grid-cols-12 md:items-baseline md:gap-6"
          >
            {/* Index & Subject */}
            <div className="flex items-center gap-3 md:col-span-3">
              <span className="font-mono text-xs font-semibold text-[#64748B]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <KickerLabel label={topic.subjectName} tone="primary" />
            </div>

            {/* Core Question & Title */}
            <div className="md:col-span-6">
              <p className="mb-1.5 font-mono text-xs font-medium text-[#16A6A0]">
                Inquiry: &ldquo;{topic.coreQuestion}&rdquo;
              </p>
              <h3 className="text-xl font-bold tracking-tight text-[#17243B] transition-colors group-hover:text-[#315BE8] sm:text-2xl">
                {topic.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                {topic.whyItMatters}
              </p>
            </div>

            {/* Metadata & Action */}
            <div className="flex items-center justify-between border-t border-[#E6EBF2] pt-3 md:col-span-3 md:flex-col md:items-end md:justify-between md:border-t-0 md:pt-0">
              <MetadataRow
                items={[
                  {label: topic.topicCategory, tone: 'secondary'},
                  {
                    label: formatAgeGroupsLabel(topic.ageGroups),
                    tone: 'neutral',
                  },
                ]}
              />
              <span className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#315BE8]">
                <span>Explore in {topic.subjectName}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {filteredTopics.length === 0 && (
        <div className="rounded-xl border border-[#E6EBF2] bg-[#F6F9FF] p-10 text-center">
          <Compass className="mx-auto mb-3 h-8 w-8 text-[#64748B]" />
          <h3 className="text-lg font-bold text-[#17243B]">
            No featured topics found for this filter
          </h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B]">
            Reset the discipline or age-group filter to browse all featured conceptual inquiries across every STEM field.
          </p>
          <div className="mt-5">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => {
                setSelectedSubjectFilter('all');
                setSelectedAgeGroupFilter('all');
              }}
            >
              Show All Featured Topics
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
