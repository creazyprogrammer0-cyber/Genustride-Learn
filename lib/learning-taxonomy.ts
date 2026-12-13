/**
 * Genustride Learn — Centralized Learning Taxonomy & Educational Architecture
 *
 * Single source of truth for:
 * 1. Education sectors (active launch sector: School Education ages 8–16;
 *    extensible for future College, University, Professional, and Lifelong sectors).
 * 2. Launch age groups / learning levels (Explorer 8–10, Discoverer 11–13, Innovator 14–16).
 * 3. Canonical six launch STEM disciplines in consistent order and naming.
 * 4. Composable classification types for topics, experiments, resources,
 *    interactive simulations, and future curriculum expansion.
 */

export type EducationSectorId =
  | 'school'
  | 'college'
  | 'university'
  | 'professional'
  | 'lifelong';

export type EducationSectorStatus = 'active' | 'planned';

export interface EducationSectorDefinition {
  readonly id: EducationSectorId;
  readonly name: string;
  readonly shortName: string;
  readonly status: EducationSectorStatus;
  readonly ageRangeLabel: string;
  readonly description: string;
}

export const EDUCATION_SECTORS: readonly EducationSectorDefinition[] = [
  {
    id: 'school',
    name: 'School STEM Education',
    shortName: 'Ages 8–16',
    status: 'active',
    ageRangeLabel: 'Ages 8–16',
    description:
      'Concept-driven, hands-on STEM exploration for school students aged 8–16 across Explorer, Discoverer, and Innovator levels.',
  },
  {
    id: 'college',
    name: 'Higher Secondary & College',
    shortName: 'College',
    status: 'planned',
    ageRangeLabel: 'Ages 16–18',
    description:
      'Planned future expansion for pre-university STEM foundations and analytical problem-solving.',
  },
  {
    id: 'university',
    name: 'University Foundations',
    shortName: 'University',
    status: 'planned',
    ageRangeLabel: 'Ages 18+',
    description:
      'Planned future expansion for undergraduate scientific, mathematical, and engineering explorations.',
  },
  {
    id: 'professional',
    name: 'Applied Technical & Professional',
    shortName: 'Professional',
    status: 'planned',
    ageRangeLabel: 'Adult Learners',
    description:
      'Planned future expansion for practical engineering, computing, and analytical skill building.',
  },
  {
    id: 'lifelong',
    name: 'Lifelong Independent Learning',
    shortName: 'Lifelong',
    status: 'planned',
    ageRangeLabel: 'All Ages',
    description:
      'Planned future expansion for self-directed scientific curiosity across all life stages.',
  },
] as const;

export const ACTIVE_LAUNCH_SECTOR_ID: EducationSectorId = 'school';

export type AgeGroupId = 'explorer' | 'discoverer' | 'innovator';

export interface AgeGroupDefinition {
  readonly id: AgeGroupId;
  readonly sectorId: 'school';
  readonly order: number;
  readonly label: string;
  readonly ageRange: string;
  readonly shortRange: string;
  readonly minAge: number;
  readonly maxAge: number;
  readonly summary: string;
  readonly learningFocus: string;
  readonly complexityGuidance: string;
  readonly pedagogicalPrinciples: readonly string[];
  readonly terminologyPolicy: string;
  readonly mathAndModelDepth: string;
  readonly experimentStyle: string;
  readonly avoidances: readonly string[];
}

export const LAUNCH_AGE_GROUPS: readonly AgeGroupDefinition[] = [
  {
    id: 'explorer',
    sectorId: 'school',
    order: 1,
    label: 'Explorer',
    ageRange: '8–10 years',
    shortRange: '8–10',
    minAge: 8,
    maxAge: 10,
    summary:
      'Spark curiosity through visual stories, everyday observations, and safe, concrete discoveries.',
    learningFocus:
      'Observing how everyday things work, asking "why" questions, and trying simple guided activities.',
    complexityGuidance:
      'Plain language, visual intuition, concrete examples, and low-barrier hands-on exploration.',
    pedagogicalPrinciples: [
      'Visual understanding and everyday analogies first',
      'Direct observation of simple cause-and-effect relationships',
      'Safe, guided hands-on activities with household materials',
      'Concrete pattern spotting and basic problem-solving',
    ],
    terminologyPolicy:
      'Use everyday words first; introduce essential scientific terms only when anchored to something visible or touchable.',
    mathAndModelDepth:
      'Counting, comparisons (more/less, faster/slower), simple ratios, and visual sketches without abstract equations.',
    experimentStyle:
      'Safe, supervised, single-variable observations ("What happens when I change this one thing?").',
    avoidances: [
      'Unnecessary symbolic equations',
      'Unexplained technical jargon',
      'Abstract multi-step mathematical derivations',
    ],
  },
  {
    id: 'discoverer',
    sectorId: 'school',
    order: 2,
    label: 'Discoverer',
    ageRange: '11–13 years',
    shortRange: '11–13',
    minAge: 11,
    maxAge: 13,
    summary:
      'Connect cause and effect through structured experiments, core scientific models, and cross-subject links.',
    learningFocus:
      'Testing hypotheses with fair experiments, reading foundational formulas, and linking ideas across STEM.',
    complexityGuidance:
      'Guided reasoning, clear variables and measurements, introductory equations, and practical builds.',
    pedagogicalPrinciples: [
      'Deeper conceptual models connecting observable effects to hidden mechanisms',
      'Structured cause-and-effect and evidence-based comparisons',
      'Fair-test investigations controlling independent and dependent variables',
      'Explicit connections across Physics, Math, Chemistry, Biology, Computing, and Engineering',
    ],
    terminologyPolicy:
      'Introduce standard scientific and technical terms alongside clear plain-language definitions and real examples.',
    mathAndModelDepth:
      'Introductory proportional formulas (e.g. V = I·R, P = F/A), graphs, tables, and unit-aware calculations.',
    experimentStyle:
      'Guided fair tests with measured trials, baseline comparisons, and written observation tables.',
    avoidances: [
      'Rote formula plugging without physical meaning',
      'Unexplained advanced calculus or university notation',
    ],
  },
  {
    id: 'innovator',
    sectorId: 'school',
    order: 3,
    label: 'Innovator',
    ageRange: '14–16 years',
    shortRange: '14–16',
    minAge: 14,
    maxAge: 16,
    summary:
      'Apply quantitative reasoning, system design, and real-world engineering principles to solve complex problems.',
    learningFocus:
      'Quantitative analysis, multi-variable investigations, instrumentation, and original engineering prototypes.',
    complexityGuidance:
      'Deeper mechanisms, mathematical relationships, experimental error analysis, and independent creation.',
    pedagogicalPrinciples: [
      'Quantitative scientific and mathematical modeling with full conceptual rigor',
      'Multi-variable experimental design and analysis of real-world deviations',
      'Engineering trade-off analysis, optimization, and prototype iteration',
      'Independent problem formulation and evidence-backed argumentation',
    ],
    terminologyPolicy:
      'Use accurate domain terminology, units, and formal scientific conventions consistently.',
    mathAndModelDepth:
      'Algebraic manipulation, vectors/trigonometry, rates of change, statistical reasoning, and algorithmic complexity.',
    experimentStyle:
      'Multi-variable investigations, calibration against theoretical models, error analysis, and open engineering challenges.',
    avoidances: [
      'Oversimplifying scientific accuracy or hiding real-world physical constraints',
    ],
  },
] as const;

export const AGE_GROUP_MAP: Record<AgeGroupId, AgeGroupDefinition> = {
  explorer: LAUNCH_AGE_GROUPS[0],
  discoverer: LAUNCH_AGE_GROUPS[1],
  innovator: LAUNCH_AGE_GROUPS[2],
};

export type LearningProgressionStageId =
  | 'foundational-knowledge'
  | 'concept-understanding'
  | 'guided-practice'
  | 'independent-exploration'
  | 'application-experimentation'
  | 'knowledge-assessment'
  | 'project-application';

export interface LearningProgressionStage {
  readonly id: LearningProgressionStageId;
  readonly order: number;
  readonly label: string;
  readonly purpose: string;
  readonly explorerEmphasis: string;
  readonly discovererEmphasis: string;
  readonly innovatorEmphasis: string;
}

/**
 * Educational progression model describing how learners move from initial
 * familiarity to applied mastery (pure curriculum structure; no accounts or grading).
 */
export const LEARNING_PROGRESSION_STAGES: readonly LearningProgressionStage[] = [
  {
    id: 'foundational-knowledge',
    order: 1,
    label: 'Foundational Knowledge',
    purpose: 'Anchor new ideas in familiar observations and prerequisite concepts.',
    explorerEmphasis: 'Notice everyday patterns and name what is happening.',
    discovererEmphasis: 'Review prerequisite concepts and key variables.',
    innovatorEmphasis: 'Connect prior physical, mathematical, or computational laws.',
  },
  {
    id: 'concept-understanding',
    order: 2,
    label: 'Concept Understanding',
    purpose: 'Explain why a principle works rather than memorizing a rule.',
    explorerEmphasis: 'Visual stories and clear cause-and-effect explanations.',
    discovererEmphasis: 'Mechanism models, diagrams, and introductory relationships.',
    innovatorEmphasis: 'Quantitative laws, system boundaries, and governing equations.',
  },
  {
    id: 'guided-practice',
    order: 3,
    label: 'Guided Practice',
    purpose: 'Work through structured questions and concrete examples.',
    explorerEmphasis: 'Simple "what happens if?" prediction prompts.',
    discovererEmphasis: 'Structured comparisons, unit reasoning, and guided calculations.',
    innovatorEmphasis: 'Multi-step modeling, edge cases, and quantitative predictions.',
  },
  {
    id: 'independent-exploration',
    order: 4,
    label: 'Independent Exploration',
    purpose: 'Test curiosity by varying conditions and inspecting real examples.',
    explorerEmphasis: 'Safe everyday observations at home or outdoors.',
    discovererEmphasis: 'Comparing two or more conditions systematically.',
    innovatorEmphasis: 'Investigating competing variables and real-world datasets.',
  },
  {
    id: 'application-experimentation',
    order: 5,
    label: 'Application & Experimentation',
    purpose: 'Verify concepts physically or interactively through direct testing.',
    explorerEmphasis: 'Simple supervised activities with immediate visual results.',
    discovererEmphasis: 'Fair-test experiments with repeatable measurement logs.',
    innovatorEmphasis: 'Calibrated experiments comparing theoretical vs. measured data.',
  },
  {
    id: 'knowledge-assessment',
    order: 6,
    label: 'Knowledge Check',
    purpose: 'Verify real understanding through conceptual self-checks (non-graded).',
    explorerEmphasis: 'Plain-language "explain it in your own words" checks.',
    discovererEmphasis: 'Cause-and-effect prediction and misconception checks.',
    innovatorEmphasis: 'Analytical reasoning, diagnostic troubleshooting, and trade-off checks.',
  },
  {
    id: 'project-application',
    order: 7,
    label: 'Project-Based Application',
    purpose: 'Combine multiple concepts to design, build, or investigate a real solution.',
    explorerEmphasis: 'Simple guided builds with clear observable outcomes.',
    discovererEmphasis: 'Structured multi-step STEM projects with recorded findings.',
    innovatorEmphasis: 'Iterative engineering prototypes, sensor systems, and optimization.',
  },
] as const;

export const LAUNCH_AUDIENCE_SCOPE_LABEL =
  'Ages 8–16 · Explorer · Discoverer · Innovator';

export const LAUNCH_AUDIENCE_SHORT_LABEL = 'School Students (Ages 8–16)';

export type DisciplineSlug =
  | 'physics'
  | 'mathematics'
  | 'chemistry'
  | 'biology'
  | 'technology'
  | 'engineering';

/**
 * Backward-compatible alias used across design tokens, navigation, and content modules.
 */
export type SubjectCategorySlug = DisciplineSlug;

/**
 * Standardized interactive activity slot kinds preparing the content model
 * for future visualizations, virtual labs, simulations, and challenges.
 */
export type InteractiveActivityKind =
  | 'interactive-visualization'
  | 'virtual-laboratory'
  | 'scientific-experiment'
  | 'physics-simulation'
  | 'mathematical-exploration'
  | 'chemistry-demonstration'
  | 'biological-model'
  | 'computing-exercise'
  | 'engineering-challenge';

export type LearningActivityType =
  | InteractiveActivityKind
  | 'concept-guide'
  | 'interactive-simulation'
  | 'virtual-experiment'
  | 'hands-on-project'
  | 'real-world-case-study'
  | 'critical-thinking-challenge';

export interface ContentAudienceMetadata {
  readonly sectorIds: readonly EducationSectorId[];
  readonly ageGroups: readonly AgeGroupId[];
  readonly primaryAgeGroup: AgeGroupId;
  readonly depthNote?: string;
}

export interface LearningObjective {
  readonly id: string;
  readonly statement: string;
  readonly targetAgeGroups: readonly AgeGroupId[];
}

export interface TopicPrerequisiteRef {
  readonly label: string;
  readonly disciplineSlug: DisciplineSlug;
  readonly topicId?: string;
  readonly note: string;
}

export interface CrossDisciplineLink {
  readonly disciplineSlug: DisciplineSlug;
  readonly connection: string;
}

export interface KeyTermDefinition {
  readonly term: string;
  readonly meaning: string;
}

export interface KnowledgeCheckItem {
  readonly prompt: string;
  readonly answerExplanation: string;
}

export interface InteractiveActivitySlot {
  readonly id: string;
  readonly title: string;
  readonly activityType: InteractiveActivityKind;
  readonly targetAgeGroups: readonly AgeGroupId[];
  readonly status: 'available' | 'planned';
  readonly summary: string;
  readonly interactiveVariables: readonly string[];
  readonly existingHref?: string;
}

export interface AgeTieredTopicContent {
  readonly ageGroup: AgeGroupId;
  readonly learningObjective: string;
  readonly explanation: string;
  readonly keyConceptTakeaway: string;
  readonly keyTerms: readonly KeyTermDefinition[];
  readonly practicalActivity: {
    readonly title: string;
    readonly duration: string;
    readonly summary: string;
  };
  readonly knowledgeCheck: KnowledgeCheckItem;
}

export interface TopicAgeProfile {
  readonly topicId: string;
  readonly disciplineSlug: DisciplineSlug;
  readonly applicableAgeGroups: readonly AgeGroupId[];
  readonly primaryAgeGroup: AgeGroupId;
  readonly prerequisites: readonly TopicPrerequisiteRef[];
  readonly calibrationNote?: string;
}

export interface CurriculumTopicScaffold extends TopicAgeProfile {
  readonly title: string;
  readonly description: string;
  readonly coreConcepts: readonly string[];
  readonly crossDisciplineConnections: readonly CrossDisciplineLink[];
  readonly tiers: Record<AgeGroupId, AgeTieredTopicContent>;
  readonly relatedProjectSlugs: readonly string[];
  readonly relatedResourceSlugs: readonly string[];
  readonly interactiveActivitySlots: readonly InteractiveActivitySlot[];
}

export interface StemDisciplineDefinition {
  readonly slug: DisciplineSlug;
  readonly order: number;
  readonly code: string;
  readonly route: `/learn/${DisciplineSlug}`;
  readonly legacyRoute: `/subjects/${DisciplineSlug}`;
  readonly legacySlugs: readonly string[];
  readonly name: string;
  readonly shortName: string;
  readonly tagline: string;
  readonly coreFocus: string;
  readonly accentHex: string;
  readonly accentTone: 'blue' | 'teal' | 'amber';
  readonly exemplarTopics: readonly string[];
  readonly sectorIds: readonly EducationSectorId[];
  readonly ageGroupIds: readonly AgeGroupId[];
}

/**
 * Canonical six launch STEM disciplines in official launch order:
 * 1. Physics
 * 2. Mathematics
 * 3. Chemistry
 * 4. Biology & Life Science
 * 5. Technology & Computing
 * 6. Engineering & Innovation
 */
export const STEM_DISCIPLINES: readonly StemDisciplineDefinition[] = [
  {
    slug: 'physics',
    order: 1,
    code: 'PHY-01',
    route: '/learn/physics',
    legacyRoute: '/subjects/physics',
    legacySlugs: [],
    name: 'Physics',
    shortName: 'Physics',
    tagline:
      'Understand the forces, energy, waves, and laws that shape our physical universe.',
    coreFocus:
      'Motion, Force, Energy, Electricity, Magnetism, Optics, and Thermodynamics.',
    accentHex: '#315BE8',
    accentTone: 'blue',
    exemplarTopics: [
      'Motion, Force & Energy',
      'Electricity & Magnetism',
      'Optics & Thermodynamics',
    ],
    sectorIds: ['school'],
    ageGroupIds: ['explorer', 'discoverer', 'innovator'],
  },
  {
    slug: 'mathematics',
    order: 2,
    code: 'MAT-02',
    route: '/learn/mathematics',
    legacyRoute: '/subjects/mathematics',
    legacySlugs: [],
    name: 'Mathematics',
    shortName: 'Mathematics',
    tagline:
      'Patterns, quantitative reasoning, and structural logic behind the physical and digital world.',
    coreFocus:
      'Arithmetic, Algebra, Geometry, Trigonometry, Statistics, Probability, and Rates of Change.',
    accentHex: '#315BE8',
    accentTone: 'blue',
    exemplarTopics: [
      'Geometry & Architecture',
      'Probability & Data Analysis',
      'Patterns, Ratios & Change',
    ],
    sectorIds: ['school'],
    ageGroupIds: ['explorer', 'discoverer', 'innovator'],
  },
  {
    slug: 'chemistry',
    order: 3,
    code: 'CHM-03',
    route: '/learn/chemistry',
    legacyRoute: '/subjects/chemistry',
    legacySlugs: [],
    name: 'Chemistry',
    shortName: 'Chemistry',
    tagline:
      'Atomic structure, chemical bonding, reactions, and materials that compose everyday life.',
    coreFocus:
      'Atomic structure, Chemical bonding, Chemical reactions, Acids and bases, Materials, and Organic chemistry.',
    accentHex: '#16A6A0',
    accentTone: 'teal',
    exemplarTopics: [
      'Chemical Bonding & Reactions',
      'Acids, Bases & Water Treatment',
      'Electrochemistry & Batteries',
    ],
    sectorIds: ['school'],
    ageGroupIds: ['explorer', 'discoverer', 'innovator'],
  },
  {
    slug: 'biology',
    order: 4,
    code: 'BIO-04',
    route: '/learn/biology',
    legacyRoute: '/subjects/biology',
    legacySlugs: ['biology-life-science'],
    name: 'Biology & Life Science',
    shortName: 'Biology',
    tagline:
      'Living cells, human physiology, genetics, microorganisms, and resilient ecosystems.',
    coreFocus:
      'Cells, Human body, Genetics, Microorganisms, Ecology, and Evolution.',
    accentHex: '#16A6A0',
    accentTone: 'teal',
    exemplarTopics: [
      'Cells & Microorganisms',
      'Human Body & Nutrition',
      'Ecology & Agriculture',
    ],
    sectorIds: ['school'],
    ageGroupIds: ['explorer', 'discoverer', 'innovator'],
  },
  {
    slug: 'technology',
    order: 5,
    code: 'TEC-05',
    route: '/learn/technology',
    legacyRoute: '/subjects/technology',
    legacySlugs: ['technology-computing'],
    name: 'Technology & Computing',
    shortName: 'Technology',
    tagline:
      'Programming, computer systems, algorithms, networks, AI, and digital security.',
    coreFocus:
      'Programming, Computer systems, Algorithms, Networking, Artificial Intelligence, and Cybersecurity.',
    accentHex: '#315BE8',
    accentTone: 'blue',
    exemplarTopics: [
      'Algorithms & Programming',
      'Computer Systems & Networking',
      'AI & Cybersecurity',
    ],
    sectorIds: ['school'],
    ageGroupIds: ['explorer', 'discoverer', 'innovator'],
  },
  {
    slug: 'engineering',
    order: 6,
    code: 'ENG-06',
    route: '/learn/engineering',
    legacyRoute: '/subjects/engineering',
    legacySlugs: ['engineering-innovation'],
    name: 'Engineering & Innovation',
    shortName: 'Engineering',
    tagline:
      'Designing mechanical, electrical, civil, and robotic systems that solve human challenges.',
    coreFocus:
      'Mechanical systems, Electrical systems, Civil engineering, Electronics, Robotics, and Design and manufacturing.',
    accentHex: '#F3A644',
    accentTone: 'amber',
    exemplarTopics: [
      'Bridges & Civil Structures',
      'Electrical Systems & Renewables',
      'Electronics, Robotics & Smart Devices',
    ],
    sectorIds: ['school'],
    ageGroupIds: ['explorer', 'discoverer', 'innovator'],
  },
] as const;

export const DISCIPLINE_MAP: Record<DisciplineSlug, StemDisciplineDefinition> = {
  physics: STEM_DISCIPLINES[0],
  mathematics: STEM_DISCIPLINES[1],
  chemistry: STEM_DISCIPLINES[2],
  biology: STEM_DISCIPLINES[3],
  technology: STEM_DISCIPLINES[4],
  engineering: STEM_DISCIPLINES[5],
};

export function getActiveEducationSector(): EducationSectorDefinition {
  return EDUCATION_SECTORS[0];
}

export function getLaunchAgeGroups(): readonly AgeGroupDefinition[] {
  return LAUNCH_AGE_GROUPS;
}

export function getAgeGroupById(id: AgeGroupId): AgeGroupDefinition {
  return AGE_GROUP_MAP[id];
}

export function formatAgeGroupBadge(id: AgeGroupId): string {
  const group = AGE_GROUP_MAP[id];
  return `${group.label} (${group.shortRange})`;
}

export function formatAgeGroupsLabel(ageGroups: readonly AgeGroupId[]): string {
  return ageGroups.map((id) => formatAgeGroupBadge(id)).join(' · ');
}

export function getLaunchDisciplines(): readonly StemDisciplineDefinition[] {
  return STEM_DISCIPLINES;
}

export function getDisciplineBySlug(
  slug: DisciplineSlug
): StemDisciplineDefinition {
  return DISCIPLINE_MAP[slug];
}

export function getDisciplineCanonicalName(slug: DisciplineSlug): string {
  return DISCIPLINE_MAP[slug].name;
}

/**
 * Resolves canonical discipline slugs (e.g. "biology") and legacy slug aliases
 * (e.g. "biology-life-science") to a valid canonical DisciplineSlug.
 */
export function resolveDisciplineSlug(rawSlug: string): DisciplineSlug {
  const normalized = rawSlug.toLowerCase().trim();
  if (normalized in DISCIPLINE_MAP) {
    return normalized as DisciplineSlug;
  }

  for (const discipline of STEM_DISCIPLINES) {
    if (discipline.legacySlugs.includes(normalized)) {
      return discipline.slug;
    }
  }

  return 'physics';
}

export function isAgeGroupMatch(
  itemAgeGroups: readonly AgeGroupId[],
  selectedAgeGroup: AgeGroupId | 'all'
): boolean {
  if (selectedAgeGroup === 'all') return true;
  return itemAgeGroups.includes(selectedAgeGroup);
}
