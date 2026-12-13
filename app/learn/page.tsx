import React from 'react';
import Link from 'next/link';
import {ArrowRight} from 'lucide-react';
import {
  Navbar,
  Footer,
  Breadcrumbs,
  Button,
  KickerLabel,
  MetadataRow,
  SectionHeading,
  SubjectCard,
  ProjectCard,
  ImageContainer,
  CTASection,
  LEARNING_STAGES,
  SubjectCategorySlug,
} from '@/components/design-system';
import {
  SUBJECTS_DATA,
  EXPLORE_FEATURED_TOPICS,
  SUGGESTED_LEARNING_PATHS,
  PLATFORM_IMAGES,
} from '@/lib/content-data';
import {PROJECTS_DATA} from '@/lib/projects-data';
import {ExploreFeaturedTopicsFilter} from '@/components/subject/explore-featured-topics-filter';
import {
  LAUNCH_AGE_GROUPS,
  LAUNCH_AUDIENCE_SHORT_LABEL,
  getLaunchDisciplines,
} from '@/lib/learning-taxonomy';

const SUBJECTS_LIST = getLaunchDisciplines().map(
  (discipline) => SUBJECTS_DATA[discipline.slug]
);

const REAL_WORLD_EXAMPLES_HIGHLIGHT = [
  {
    subject: 'Physics',
    slug: 'physics' as SubjectCategorySlug,
    topic: 'Magnetism & Electricity',
    title: 'How Electric Motors & Household Power Grids Work',
    explanation:
      'See how the Lorentz force spins copper coils inside fans, water pumps, and electric vehicles—and how transformers deliver 220V power across transmission lines.',
    imageSrc: PLATFORM_IMAGES.learnRealWorldElectronics,
    imageAlt:
      'Electrical engineer testing an oscilloscope and circuit bench to analyze alternating current waveforms and motor power electronics',
  },
  {
    subject: 'Engineering & Mathematics',
    slug: 'engineering' as SubjectCategorySlug,
    topic: 'Civil Engineering & Trigonometry',
    title: 'How Bridges Carry Heavy Loads Across Turbulent Rivers',
    explanation:
      'Discover why triangular Warren and Pratt trusses distribute downward weight into balanced tension and compression members without buckling.',
    imageSrc: PLATFORM_IMAGES.learnRealWorldBridge,
    imageAlt:
      'Long-span triangulated steel truss bridge structure crossing a wide river channel under real traffic loads',
  },
  {
    subject: 'Biology & Chemistry',
    slug: 'biology' as SubjectCategorySlug,
    topic: 'Cells, Microorganisms & Agriculture',
    title: 'How Soil Microbes, Osmosis & Stomata Sustain Crops',
    explanation:
      'Trace how nitrogen-fixing root bacteria and leaf guard-cell turgor pressure enable plants to grow and adapt to seasonal water and salinity shifts.',
    imageSrc: PLATFORM_IMAGES.learnRealWorldAgriculture,
    imageAlt:
      'Close-up photograph of green crop seedlings growing in nutrient soil inside an agricultural research greenhouse',
  },
];

const PRACTICAL_EXPERIMENTS_HIGHLIGHT = [
  {
    subject: 'Physics',
    slug: 'physics' as SubjectCategorySlug,
    projectHref: '/projects/build-a-simple-electric-circuit',
    ...SUBJECTS_DATA.physics.experimentsAndActivities[0],
  },
  {
    subject: 'Chemistry',
    slug: 'chemistry' as SubjectCategorySlug,
    projectHref: '/projects/explore-water-filtration',
    ...SUBJECTS_DATA.chemistry.experimentsAndActivities[0],
  },
  {
    subject: 'Biology & Life Science',
    slug: 'biology' as SubjectCategorySlug,
    projectHref: '/projects/leaf-stomata-microscopy-and-osmosis',
    ...SUBJECTS_DATA.biology.experimentsAndActivities[0],
  },
  {
    subject: 'Engineering & Innovation',
    slug: 'engineering' as SubjectCategorySlug,
    projectHref: '/projects/load-test-a-structural-truss-bridge',
    ...SUBJECTS_DATA.engineering.experimentsAndActivities[0],
  },
];

const PROJECTS_HIGHLIGHT = PROJECTS_DATA.slice(0, 4);

export default function ExploreLearningPage() {
  return (
    <div id="top" className="min-h-screen flex flex-col bg-transparent">
      <Navbar
        activeSection="learn"
        primaryCtaLabel="Explore Learning"
        primaryCtaHref="/learn"
      />

      {/* Breadcrumbs Bar */}
      <div className="bg-[#F6F9FF] border-b border-[#E6EBF2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs
            items={[
              {id: 'home', label: 'Home', href: '/'},
              {id: 'learn', label: 'Explore Learning', current: true},
            ]}
          />

          <div className="text-xs text-[#64748B]">
            Understand → Explore → Apply → Create
          </div>
        </div>
      </div>

      <main id="main-content" className="flex-1">
        {/* =====================================================================
            HERO & 1. LEARNING INTRODUCTION
           ===================================================================== */}
        <section className="relative overflow-hidden bg-[#FFFFFF] border-b border-[#E6EBF2] py-14 sm:py-20 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 left-1/4 w-[36rem] h-[36rem] rounded-full ambient-glow-blue"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-16 right-10 w-[28rem] h-[28rem] rounded-full ambient-glow-teal"
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <MetadataRow
                  items={[
                    {label: 'Explore Learning Hub', tone: 'primary'},
                    {label: '6 Core STEM Disciplines', tone: 'secondary'},
                    {label: LAUNCH_AUDIENCE_SHORT_LABEL, tone: 'neutral'},
                  ]}
                />

                <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold text-[#17243B] tracking-tight leading-[1.1] text-balance">
                  Explore Ideas. Understand the World.
                </h1>

                <p className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-2xl">
                  Discover different fields of knowledge through understandable
                  explanations, real-world examples, practical exploration, and
                  meaningful learning experiences.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  <Button
                    variant="primary"
                    size="lg"
                    href="#subject-categories"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                  >
                    Choose a Subject Area
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    href="#learning-paths"
                  >
                    View Suggested Learning Paths
                  </Button>
                </div>
              </div>

              {/* Clean Hairline Ledger Card (No nested 2x2 sub-boxes) */}
              <div className="lg:col-span-5">
                <div className="surface-card rounded-2xl p-6 sm:p-7 bg-white space-y-4">
                  <KickerLabel
                    index="01"
                    label="Learning Introduction"
                    tone="primary"
                  />
                  <h2 className="text-xl font-bold text-[#17243B]">
                    How to Explore on Genustride Learn
                  </h2>
                  <p className="text-sm text-[#64748B] leading-relaxed">
                    Designed for school students aged 8–16 across Explorer
                    (8–10), Discoverer (11–13), and Innovator (14–16) levels,
                    every discipline follows our four-step progression:
                  </p>

                  <ul className="divide-y divide-[#E6EBF2] border-t border-[#E6EBF2]">
                    {LEARNING_STAGES.map((stage) => (
                      <li
                        key={stage.id}
                        className="py-3 flex items-baseline justify-between gap-4 text-xs"
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono tabular-nums font-bold text-[#315BE8]">
                            {stage.step}
                          </span>
                          <span className="font-bold text-[#17243B] text-sm">
                            {stage.label}
                          </span>
                        </div>
                        <span className="text-[#64748B] text-right">
                          {stage.question}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================================
            2. SIX SUBJECT CATEGORIES
           ===================================================================== */}
        <section
          id="subject-categories"
          className="py-16 sm:py-24 bg-[#F6F9FF] border-b border-[#E6EBF2]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <SectionHeading
              index="02"
              kicker="Six STEM Disciplines · Ages 8–16"
              title="Choose a Field of Knowledge to Explore"
              description="Each subject landing page includes its core topic categories, real-world connections, practical examples, hands-on experiments, and build projects—structured for Explorer (8–10), Discoverer (11–13), and Innovator (14–16) learners."
            />

            {/* Launch Age-Group Progression Strip (Explorer 8-10, Discoverer 11-13, Innovator 14-16) */}
            <div className="rounded-2xl border border-[#E6EBF2] bg-white overflow-hidden grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E6EBF2]">
              {LAUNCH_AGE_GROUPS.map((group) => (
                <div key={group.id} className="p-5 sm:p-6 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[#315BE8]">
                      LEVEL 0{group.order} · {group.label.toUpperCase()}
                    </span>
                    <span className="font-mono text-[#16A6A0] font-semibold">
                      Ages {group.shortRange}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#17243B]">
                    {group.summary}
                  </p>
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    {group.learningFocus}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {SUBJECTS_LIST.map((subject) => (
                <SubjectCard
                  key={subject.slug}
                  title={subject.title}
                  disciplineCode={subject.disciplineCode}
                  levelScope={subject.levelScope}
                  description={subject.shortDescription}
                  coreFocus={subject.coreFocus}
                  exemplarTopics={subject.exemplarTopics}
                  imageSrc={subject.imageSrc}
                  imageAlt={subject.imageAlt}
                  accentColor={subject.accentColor}
                  href={subject.route}
                />
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            3. FEATURED TOPICS (Interactive Leaf Client Component)
           ===================================================================== */}
        <section
          id="featured-topics"
          className="py-16 sm:py-24 bg-[#FFFFFF] border-b border-[#E6EBF2]"
        >
          <ExploreFeaturedTopicsFilter topics={EXPLORE_FEATURED_TOPICS} />
        </section>

        {/* =====================================================================
            4. REAL-WORLD LEARNING EXAMPLES
           ===================================================================== */}
        <section
          id="real-world-examples"
          className="py-16 sm:py-24 bg-[#F6F9FF] border-b border-[#E6EBF2]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <SectionHeading
              index="04"
              kicker="Real-World Learning Examples"
              kickerTone="secondary"
              title="See How Academic Concepts Explain Everyday Reality"
              description="When you look closely at a spinning electric motor, a river bridge truss, or a growing crop field, you see physics, mathematics, chemistry, and biology working together."
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
              {REAL_WORLD_EXAMPLES_HIGHLIGHT.map((item) => (
                <article
                  key={item.title}
                  className="group surface-card surface-card-interactive rounded-xl p-6 bg-white flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    <Link
                      href={`/learn/${item.slug}`}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="block rounded-lg overflow-hidden"
                    >
                      <ImageContainer
                        src={item.imageSrc}
                        alt={item.imageAlt}
                        aspectRatio="4:3"
                        rounded="lg"
                        imageClassName="group-hover:scale-[1.02] transition-transform duration-300 ease-out"
                      />
                    </Link>

                    <MetadataRow
                      items={[
                        {label: item.subject, tone: 'primary'},
                        {label: item.topic, tone: 'secondary'},
                      ]}
                    />

                    <h3 className="text-xl font-bold text-[#17243B] tracking-tight">
                      <Link
                        href={`/learn/${item.slug}`}
                        className="group-hover:text-[#315BE8] transition-colors"
                      >
                        {item.title}
                      </Link>
                    </h3>

                    <p className="text-sm text-[#64748B] leading-relaxed">
                      {item.explanation}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E6EBF2] flex items-center justify-between">
                    <span className="text-xs text-[#64748B]">
                      Real-World Case Study
                    </span>
                    <Link
                      href={`/learn/${item.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#315BE8] hover:text-[#2548C9]"
                    >
                      <span>Explore Subject</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            5. PRACTICAL EXPERIMENTS
           ===================================================================== */}
        <section
          id="practical-experiments"
          className="py-16 sm:py-24 bg-[#FFFFFF] border-b border-[#E6EBF2]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <SectionHeading
              index="05"
              kicker="Practical Experiments & Observations"
              title="Verify Principles With Your Own Hands and Eyes"
              description="Every subject includes structured experiments using straightforward apparatus so you can test predictions and observe mechanisms directly."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {PRACTICAL_EXPERIMENTS_HIGHLIGHT.map((exp) => (
                <div
                  key={exp.id}
                  className="surface-card rounded-2xl p-6 sm:p-7 bg-white flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <MetadataRow
                      items={[
                        {label: exp.subject, tone: 'primary'},
                        {label: exp.topic, tone: 'secondary'},
                        {label: exp.duration, tone: 'neutral', mono: true},
                      ]}
                    />

                    <h3 className="text-lg sm:text-xl font-bold text-[#17243B]">
                      {exp.title}
                    </h3>

                    <p className="text-sm text-[#64748B] leading-relaxed">
                      {exp.procedure}
                    </p>

                    <div className="pt-3 border-t border-[#E6EBF2] text-xs text-[#64748B] leading-relaxed">
                      <strong className="text-[#17243B] font-semibold">
                        Apparatus:{' '}
                      </strong>
                      {exp.materials}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E6EBF2] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#16A6A0] font-medium">
                      Discovery: {exp.whatYouDiscover}
                    </span>
                    <Link
                      href={exp.projectHref}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#315BE8] hover:text-[#2548C9] shrink-0"
                    >
                      <span>Open 16-Part Lab Guide</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            6. PROJECT-BASED LEARNING (Direct links to 16-part /projects/[slug])
           ===================================================================== */}
        <section
          id="project-based-learning"
          className="py-16 sm:py-24 bg-[#F6F9FF] border-b border-[#E6EBF2]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <SectionHeading
              index="06"
              kicker="Project-Based Learning"
              kickerTone="accent"
              title="Move From Understanding to Building Real Solutions"
              description="In Stage 04 (Create), learners combine concepts across subjects to prototype instruments, structural models, and environmental sensors."
              action={
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#315BE8] hover:text-[#2548C9]"
                >
                  <span>View All 10 Experiment Guides (/projects)</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              }
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {PROJECTS_HIGHLIGHT.map((project) => (
                <ProjectCard
                  key={project.slug}
                  title={project.title}
                  subject={project.subjectLabel}
                  level={project.difficulty}
                  duration={project.estimatedTime}
                  imageSrc={project.imageSrc}
                  imageAlt={project.imageAlt}
                  whyItMatters={project.subtitle}
                  scientificPrinciple={project.coreMechanismFormula}
                  whatYouCreate={project.whatYouCreateSummary}
                  href={`/projects/${project.slug}`}
                  actionLabel="Open Full 16-Part Guide"
                />
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================================
            7. SUGGESTED LEARNING PATHS
           ===================================================================== */}
        <section
          id="learning-paths"
          className="py-16 sm:py-24 bg-[#FFFFFF] border-b border-[#E6EBF2]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <SectionHeading
              index="07"
              kicker="Suggested Learning Paths"
              title="Guided Journeys Across Interconnected Subjects"
              description="Not sure where to begin? Follow one of these curated three-stage pathways showing how fundamental science and math lead directly to engineering and real-world creation."
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {SUGGESTED_LEARNING_PATHS.map((path) => (
                <div
                  key={path.id}
                  className="surface-card rounded-2xl p-6 sm:p-8 bg-white flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-3">
                    <MetadataRow
                      items={[
                        {label: path.pathNumber, tone: 'primary', mono: true},
                        {label: path.audience, tone: 'secondary'},
                      ]}
                    />

                    <h3 className="text-xl font-bold text-[#17243B] tracking-tight">
                      {path.title}
                    </h3>

                    <p className="text-sm text-[#64748B] leading-relaxed">
                      {path.summary}
                    </p>
                  </div>

                  {/* Clean Hairline Step Progression instead of nested sub-cards */}
                  <div className="divide-y divide-[#E6EBF2] border-t border-[#E6EBF2]">
                    {path.steps.map((step) => (
                      <Link
                        key={step.step}
                        href={`/learn/${step.slug}`}
                        className="py-3.5 flex items-center justify-between gap-4 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] rounded-xs"
                      >
                        <div className="flex items-baseline gap-3">
                          <span className="font-mono tabular-nums text-xs font-bold text-[#315BE8] shrink-0">
                            0{step.step}
                          </span>
                          <div>
                            <div className="text-sm font-bold text-[#17243B] group-hover:text-[#315BE8] transition-colors">
                              {step.subject}
                            </div>
                            <p className="text-xs text-[#64748B] mt-0.5">
                              {step.topic}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-[#315BE8] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <CTASection
                kicker="Start With Any Subject"
                title="Don't Just Memorize Formulas. Discover How the World Works."
                description="Pick any of our six core fields of knowledge to begin exploring concepts, experiments, and real-world applications."
                primaryActionLabel="Start With Physics"
                primaryActionHref="/learn/physics"
                secondaryActionLabel="Start With Mathematics"
                secondaryActionHref="/learn/mathematics"
                surface="soft-blue"
              />
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
