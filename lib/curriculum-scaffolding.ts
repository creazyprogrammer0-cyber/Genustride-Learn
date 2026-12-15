/**
 * Genustride Learn — Age-Tiered Curriculum Scaffolding & Topic Calibration
 *
 * Single source of truth for:
 * 1. Audited age-group applicability and prerequisites for all 38 existing
 *    topics across the six canonical STEM disciplines.
 * 2. Twelve representative 3-tier progressive curriculum scaffolds (2 per
 *    discipline) with genuinely distinct Explorer (8–10), Discoverer (11–13),
 *    and Innovator (14–16) objectives, explanations, terminology, activities,
 *    and non-graded conceptual self-checks.
 * 3. Standardized InteractiveActivitySlot blueprints preparing the content
 *    model for future interactive visualizations, virtual labs, and challenges.
 */

import type {
  AgeGroupId,
  CurriculumTopicScaffold,
  DisciplineSlug,
  InteractiveActivityKind,
  TopicAgeProfile,
} from './learning-taxonomy';

const makeTopicKey = (disciplineSlug: DisciplineSlug, topicId: string) =>
  `${disciplineSlug}:${topicId}`;

/**
 * Audited age-group applicability and prerequisite profiles for all 38 topics
 * defined in `lib/content-data.ts`. Advanced topics remain preserved intact
 * while clearly signaling target level and prerequisite foundations.
 */
export const TOPIC_AGE_PROFILES: readonly TopicAgeProfile[] = [
  // 1. Physics (7 topics)
  {
    topicId: 'motion',
    disciplineSlug: 'physics',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [],
  },
  {
    topicId: 'force',
    disciplineSlug: 'physics',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [
      {
        label: 'Everyday Motion & Speed',
        disciplineSlug: 'physics',
        topicId: 'motion',
        note: 'Observing how objects start, stop, speed up, and turn prepares learners to study forces.',
      },
    ],
  },
  {
    topicId: 'energy',
    disciplineSlug: 'physics',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Force & Motion',
        disciplineSlug: 'physics',
        topicId: 'force',
        note: 'Understanding pushes, pulls, and motion anchors kinetic and potential energy transfer.',
      },
    ],
  },
  {
    topicId: 'electricity',
    disciplineSlug: 'physics',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Energy Transfer Basics',
        disciplineSlug: 'physics',
        topicId: 'energy',
        note: 'Seeing batteries as stored energy helps explain why circuits light bulbs and spin motors.',
      },
    ],
  },
  {
    topicId: 'magnetism',
    disciplineSlug: 'physics',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Electricity & Closed Circuits',
        disciplineSlug: 'physics',
        topicId: 'electricity',
        note: 'Electromagnetism builds on understanding electric current in wires.',
      },
      {
        label: 'Force & Direction',
        disciplineSlug: 'physics',
        topicId: 'force',
        note: 'Magnetic attraction, repulsion, and motor torque are directional forces.',
      },
    ],
    calibrationNote:
      'Explorer (8–10) learners can safely observe permanent magnets attracting iron; electromagnetic induction and Lorentz motor torque are calibrated for Discoverer (11–13) and Innovator (14–16).',
  },
  {
    topicId: 'optics',
    disciplineSlug: 'physics',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [],
  },
  {
    topicId: 'thermodynamics',
    disciplineSlug: 'physics',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Energy & Heat Flow',
        disciplineSlug: 'physics',
        topicId: 'energy',
        note: 'Temperature differences and energy conservation underpin thermodynamic cycles.',
      },
    ],
    calibrationNote:
      'Heat transfer and melting/freezing are approachable in Discoverer (11–13); heat pumps and thermodynamic efficiency belong in Innovator (14–16).',
  },

  // 2. Mathematics (7 topics)
  {
    topicId: 'arithmetic',
    disciplineSlug: 'mathematics',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [],
  },
  {
    topicId: 'algebra',
    disciplineSlug: 'mathematics',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Arithmetic, Ratios & Patterns',
        disciplineSlug: 'mathematics',
        topicId: 'arithmetic',
        note: 'Confidence with arithmetic operations and ratios enables symbolic unknowns and equations.',
      },
    ],
    calibrationNote:
      'Explorer (8–10) learners build readiness through visual number patterns and missing-value puzzles before formal algebraic equations in Discoverer (11–13).',
  },
  {
    topicId: 'geometry',
    disciplineSlug: 'mathematics',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [],
  },
  {
    topicId: 'trigonometry',
    disciplineSlug: 'mathematics',
    applicableAgeGroups: ['innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Geometry & Triangle Similarity',
        disciplineSlug: 'mathematics',
        topicId: 'geometry',
        note: 'Right-triangle angles and similar triangles form the geometric meaning of sine, cosine, and tangent.',
      },
      {
        label: 'Algebraic Ratios',
        disciplineSlug: 'mathematics',
        topicId: 'algebra',
        note: 'Rearranging ratio equations is needed to solve for unknown heights and force components.',
      },
    ],
    calibrationNote:
      'Calibrated for Innovator (14–16). Younger learners should first master angles, symmetry, and similar triangles in Geometry.',
  },
  {
    topicId: 'statistics',
    disciplineSlug: 'mathematics',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Arithmetic & Averages',
        disciplineSlug: 'mathematics',
        topicId: 'arithmetic',
        note: 'Comparing counts, proportions, and averages supports real-world data interpretation.',
      },
    ],
  },
  {
    topicId: 'probability',
    disciplineSlug: 'mathematics',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Fractions & Percentages',
        disciplineSlug: 'mathematics',
        topicId: 'arithmetic',
        note: 'Probabilities express likelihood as fractions and percentages between 0 and 1.',
      },
    ],
    calibrationNote:
      'Basic chance and fair-dice experiments fit Discoverer (11–13); conditional probability and Bayes reasoning are calibrated for Innovator (14–16).',
  },
  {
    topicId: 'calculus',
    disciplineSlug: 'mathematics',
    applicableAgeGroups: ['innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Algebra & Functions',
        disciplineSlug: 'mathematics',
        topicId: 'algebra',
        note: 'Understanding how one quantity depends on another is essential before studying rates of change.',
      },
      {
        label: 'Geometry & Slope Intuition',
        disciplineSlug: 'mathematics',
        topicId: 'geometry',
        note: 'Tangent slopes and area under curves grow directly out of coordinate geometry.',
      },
      {
        label: 'Trigonometry',
        disciplineSlug: 'mathematics',
        topicId: 'trigonometry',
        note: 'Optimization in physics and solar angles frequently pairs rates of change with trigonometric functions.',
      },
    ],
    calibrationNote:
      'Preserved as an upper-level Innovator (14–16) bridge topic. Explorer and Discoverer learners should build intuition through Motion graphs and Geometry before encountering derivatives and integrals.',
  },

  // 3. Chemistry (6 topics)
  {
    topicId: 'atomic-structure',
    disciplineSlug: 'chemistry',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Observable Properties of Materials',
        disciplineSlug: 'chemistry',
        topicId: 'materials',
        note: 'Observing solids, liquids, gases, and material differences motivates asking what matter is made of.',
      },
    ],
    calibrationNote:
      'Explorer (8–10) learners should start with observable properties of matter and mixtures before atomic shells and periodic groups in Discoverer (11–13).',
  },
  {
    topicId: 'chemical-bonding',
    disciplineSlug: 'chemistry',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Atomic Building Blocks (for Discoverer+)',
        disciplineSlug: 'chemistry',
        topicId: 'atomic-structure',
        note: 'Discoverer and Innovator learners connect electron sharing and transfer to material properties.',
      },
    ],
  },
  {
    topicId: 'chemical-reactions',
    disciplineSlug: 'chemistry',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Materials & Everyday Changes',
        disciplineSlug: 'chemistry',
        topicId: 'materials',
        note: 'Distinguishing physical changes (melting, dissolving) from chemical changes builds strong reaction intuition.',
      },
    ],
  },
  {
    topicId: 'acids-and-bases',
    disciplineSlug: 'chemistry',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Chemical Reactions',
        disciplineSlug: 'chemistry',
        topicId: 'chemical-reactions',
        note: 'Neutralization and indicator color changes are classic chemical reactions.',
      },
    ],
    calibrationNote:
      'Natural indicators and safe sour/soapy comparisons fit Discoverer (11–13); logarithmic pH and buffer chemistry are calibrated for Innovator (14–16).',
  },
  {
    topicId: 'materials',
    disciplineSlug: 'chemistry',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [],
  },
  {
    topicId: 'organic-chemistry',
    disciplineSlug: 'chemistry',
    applicableAgeGroups: ['innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Atomic Structure',
        disciplineSlug: 'chemistry',
        topicId: 'atomic-structure',
        note: 'Carbon’s four valence electrons explain why it forms chains, rings, and diverse molecules.',
      },
      {
        label: 'Chemical Bonding',
        disciplineSlug: 'chemistry',
        topicId: 'chemical-bonding',
        note: 'Covalent bonding and polarity govern organic functional group behavior.',
      },
    ],
    calibrationNote:
      'Preserved for Innovator (14–16) learners ready for molecular structure and functional groups. Younger learners should build foundations in Materials and Chemical Reactions first.',
  },

  // 4. Biology & Life Science (6 topics)
  {
    topicId: 'cells',
    disciplineSlug: 'biology',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [],
  },
  {
    topicId: 'human-body',
    disciplineSlug: 'biology',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [
      {
        label: 'Living Cells',
        disciplineSlug: 'biology',
        topicId: 'cells',
        note: 'Understanding that tissues and organs are built from specialized cells unifies anatomy and physiology.',
      },
    ],
  },
  {
    topicId: 'genetics',
    disciplineSlug: 'biology',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Cells & Nucleus Function',
        disciplineSlug: 'biology',
        topicId: 'cells',
        note: 'Knowing where genetic instructions reside inside cells makes heredity and DNA concrete.',
      },
    ],
    calibrationNote:
      'Inherited observable traits fit Discoverer (11–13); DNA base-pairing and protein synthesis belong in Innovator (14–16).',
  },
  {
    topicId: 'microorganisms',
    disciplineSlug: 'biology',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Living Cells',
        disciplineSlug: 'biology',
        topicId: 'cells',
        note: 'Recognizing single-celled life explains how bacteria and yeasts grow and transform matter.',
      },
    ],
  },
  {
    topicId: 'ecology',
    disciplineSlug: 'biology',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [],
  },
  {
    topicId: 'evolution',
    disciplineSlug: 'biology',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Ecology & Habitats',
        disciplineSlug: 'biology',
        topicId: 'ecology',
        note: 'Environmental pressures explain why certain traits help organisms survive.',
      },
      {
        label: 'Genetics & Variation',
        disciplineSlug: 'biology',
        topicId: 'genetics',
        note: 'Heritable trait variation drives adaptation across generations.',
      },
    ],
    calibrationNote:
      'Observable plant/animal adaptations fit Discoverer (11–13); natural selection dynamics and antibiotic resistance belong in Innovator (14–16).',
  },

  // 5. Technology & Computing (6 topics)
  {
    topicId: 'programming',
    disciplineSlug: 'technology',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [],
  },
  {
    topicId: 'computer-systems',
    disciplineSlug: 'technology',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Electricity & Switches',
        disciplineSlug: 'physics',
        topicId: 'electricity',
        note: 'Digital logic gates are built from fast electrical switches representing 0 and 1.',
      },
    ],
    calibrationNote:
      'Everyday ON/OFF (1 and 0) switches and AND/OR/NOT decision rules fit Explorer (8–10); truth tables and multi-gate circuits fit Discoverer (11–13); Boolean algebra, universal gates, and binary adders fit Innovator (14–16).',
  },
  {
    topicId: 'algorithms',
    disciplineSlug: 'technology',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Step-by-Step Instructions',
        disciplineSlug: 'technology',
        topicId: 'programming',
        note: 'Clear sequences and decision steps prepare learners to compare algorithm efficiency.',
      },
    ],
  },
  {
    topicId: 'networking',
    disciplineSlug: 'technology',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Computer Systems',
        disciplineSlug: 'technology',
        topicId: 'computer-systems',
        note: 'Knowing how devices encode data makes packet routing and web requests understandable.',
      },
    ],
  },
  {
    topicId: 'artificial-intelligence',
    disciplineSlug: 'technology',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Algorithms',
        disciplineSlug: 'technology',
        topicId: 'algorithms',
        note: 'Contrasting explicit step-by-step rules with pattern learning clarifies how AI differs from regular code.',
      },
      {
        label: 'Statistics & Data Trends',
        disciplineSlug: 'mathematics',
        topicId: 'statistics',
        note: 'Machine learning models learn statistical patterns from training datasets.',
      },
    ],
    calibrationNote:
      'Conceptual pattern-recognition examples fit Discoverer (11–13); training data bias, evaluation, and model limits are calibrated for Innovator (14–16).',
  },
  {
    topicId: 'cybersecurity',
    disciplineSlug: 'technology',
    applicableAgeGroups: ['innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Networking & Public Channels',
        disciplineSlug: 'technology',
        topicId: 'networking',
        note: 'Understanding how data crosses shared networks explains why encryption is necessary.',
      },
      {
        label: 'Algorithms',
        disciplineSlug: 'technology',
        topicId: 'algorithms',
        note: 'Ciphers and cryptographic hashes are mathematical algorithms designed to resist reversal.',
      },
    ],
    calibrationNote:
      'Preserved for Innovator (14–16) learners studying encryption and hashing. Safe digital habits should be taught earlier as foundational digital literacy.',
  },

  // 6. Engineering & Innovation (6 topics)
  {
    topicId: 'mechanical-systems',
    disciplineSlug: 'engineering',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [
      {
        label: 'Force & Motion',
        disciplineSlug: 'physics',
        topicId: 'force',
        note: 'Simple machines and hydraulics redirect and multiply applied forces.',
      },
    ],
  },
  {
    topicId: 'electrical-systems',
    disciplineSlug: 'engineering',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Electricity & Circuits',
        disciplineSlug: 'physics',
        topicId: 'electricity',
        note: 'Voltage, current, and power calculations govern solar panels and battery storage.',
      },
    ],
  },
  {
    topicId: 'civil-engineering',
    disciplineSlug: 'engineering',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Geometry & Triangles',
        disciplineSlug: 'mathematics',
        topicId: 'geometry',
        note: 'Triangular geometry provides rigidity in trusses, roofs, and bridges.',
      },
      {
        label: 'Balanced Forces',
        disciplineSlug: 'physics',
        topicId: 'force',
        note: 'Structures stand safely when supporting reactions balance gravity and live loads.',
      },
    ],
    calibrationNote:
      'Bridge supports, triangle rigidity, and load comparisons fit Explorer (8–10); tension, compression, load paths, and reactions fit Discoverer (11–13); static equilibrium (ΣFx, ΣFy, ΣM), determinacy (m + r = 2j), axial stress (σ = F/A), and safety factors fit Innovator (14–16).',
  },
  {
    topicId: 'electronics',
    disciplineSlug: 'engineering',
    applicableAgeGroups: ['innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Electricity & Circuits',
        disciplineSlug: 'physics',
        topicId: 'electricity',
        note: 'Ohm’s Law and series/parallel paths are required before transistor switching and sensor circuits.',
      },
      {
        label: 'Computer Systems',
        disciplineSlug: 'technology',
        topicId: 'computer-systems',
        note: 'Microcontrollers bridge analog electronics with digital logic.',
      },
    ],
    calibrationNote:
      'Calibrated for Innovator (14–16). Explorer and Discoverer learners should start with safe 3V DC breadboard circuits in Physics.',
  },
  {
    topicId: 'robotics',
    disciplineSlug: 'engineering',
    applicableAgeGroups: ['discoverer', 'innovator'],
    primaryAgeGroup: 'innovator',
    prerequisites: [
      {
        label: 'Mechanical Systems',
        disciplineSlug: 'engineering',
        topicId: 'mechanical-systems',
        note: 'Actuators, linkages, and wheels turn motor rotation into controlled movement.',
      },
      {
        label: 'Programming & Logic',
        disciplineSlug: 'technology',
        topicId: 'programming',
        note: 'Robots rely on sensor-driven conditional rules and feedback loops.',
      },
    ],
  },
  {
    topicId: 'design-and-manufacturing',
    disciplineSlug: 'engineering',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [],
  },
] as const;

const TOPIC_AGE_PROFILE_MAP: Record<string, TopicAgeProfile> =
  TOPIC_AGE_PROFILES.reduce(
    (acc, profile) => {
      acc[makeTopicKey(profile.disciplineSlug, profile.topicId)] = profile;
      return acc;
    },
    {} as Record<string, TopicAgeProfile>
  );

/**
 * Representative 3-tier curriculum scaffolds (2 foundational topics per
 * discipline = 12 complete Explorer / Discoverer / Innovator progressions).
 */
export const CURRICULUM_TOPIC_SCAFFOLDS: readonly CurriculumTopicScaffold[] = [
  // ===========================================================================
  // 1. PHYSICS — Representative Topics (Force & Electricity)
  // ===========================================================================
  {
    topicId: 'force',
    disciplineSlug: 'physics',
    title: 'Force, Friction & Motion Control',
    description:
      'How pushes, pulls, mass, and surface friction determine whether an object stays still, speeds up, slows down, or changes direction.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [
      {
        label: 'Motion & Speed Observation',
        disciplineSlug: 'physics',
        topicId: 'motion',
        note: 'Recognizing fast vs. slow movement and direction changes comes before measuring forces.',
      },
    ],
    coreConcepts: [
      'Balanced vs. unbalanced pushes and pulls',
      'Inertia and resistance to changes in motion',
      'Surface friction as a resisting force',
      'Quantitative link between net force, mass, and acceleration',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'mathematics',
        connection: 'Proportional ratios, slope of speed-time graphs, and vector components.',
      },
      {
        disciplineSlug: 'engineering',
        connection: 'Braking distances, bridge load reactions, and mechanical advantage in levers.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Observe how stronger pushes, heavier objects, and rougher surfaces change how far and how fast something moves.',
        explanation:
          'A force is simply a push or a pull. When you gently roll a toy car on a smooth tile floor, it glides a long way. On a thick rug, tiny bumps rub against the wheels and slow it down—that rubbing is called friction. A heavier box takes a much stronger push to get moving, and it is also harder to stop once it slides.',
        keyConceptTakeaway:
          'Unbalanced pushes and pulls start, stop, or turn objects; heavier objects and rougher surfaces resist motion more.',
        keyTerms: [
          {term: 'Force', meaning: 'A push or a pull acting on an object.'},
          {term: 'Friction', meaning: 'The rubbing between two touching surfaces that slows sliding or rolling.'},
        ],
        practicalActivity: {
          title: 'Ramp & Surface Roll Test',
          duration: '20 mins',
          summary:
            'Roll the same small ball or toy car down a cardboard ramp onto tile, paper, and a towel, marking where it stops each time to compare surface friction.',
        },
        knowledgeCheck: {
          prompt:
            'Why does a bicycle coast much farther on a smooth road than on loose sand even when you stop pedaling at the same speed?',
          answerExplanation:
            'Loose sand pushes back against the tires with much stronger friction than smooth asphalt, quickly draining the bicycle’s forward motion.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Explain how net force and mass govern acceleration, and compare balanced vs. unbalanced forces in real motion.',
        explanation:
          'Multiple forces usually act on an object at once—gravity pulls down, the ground pushes up, pedaling pushes forward, and air drag plus friction push backward. When opposing forces are equal (balanced), velocity does not change. When one side is stronger, there is a net force that accelerates the object. For the same push, doubling an object’s mass cuts its acceleration in half: F_net = m · a.',
        keyConceptTakeaway:
          'Acceleration depends on net force divided by mass (a = F_net / m); constant-speed motion occurs when forces balance.',
        keyTerms: [
          {term: 'Net Force (F_net)', meaning: 'The overall unbalanced force left after combining all opposing pushes and pulls.'},
          {term: 'Mass (m)', meaning: 'The amount of matter in an object, which measures its resistance to acceleration (inertia).'},
          {term: 'Acceleration (a)', meaning: 'How quickly an object’s speed or direction changes over time.'},
        ],
        practicalActivity: {
          title: 'Mass vs. Stopping Distance Fair Test',
          duration: '30 mins',
          summary:
            'Slide an empty plastic cup and a coin-loaded cup from the same ramp height, keeping ramp angle fixed, and measure how load mass changes impact distance.',
        },
        knowledgeCheck: {
          prompt:
            'A loaded rickshaw and an empty bicycle move at the same speed. Why does the rickshaw need a much larger braking force to stop in the same distance?',
          answerExplanation:
            'Because the rickshaw has much greater mass, achieving the same negative acceleration (deceleration) requires proportionally more braking force (F = m · a).',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Resolve forces into vector components on inclined planes and model friction and momentum transfer quantitatively.',
        explanation:
          'Force is a vector quantity defined by both magnitude and direction. On an inclined ramp of angle θ, gravity splits into a parallel driving component (F∥ = m·g·sin θ) and a perpendicular normal force (N = m·g·cos θ) that sets maximum static or kinetic friction (f = μ·N). Combining Newton’s Second Law (ΣF = m·a = dp/dt) with work-energy analysis lets engineers calculate safe highway stopping distances and structural safety factors.',
        keyConceptTakeaway:
          'Vector force decomposition (ΣF_x, ΣF_y) and friction coefficients (f ≤ μ·N) predict exact acceleration, slip thresholds, and braking distances.',
        keyTerms: [
          {term: 'Force Vector Components', meaning: 'Splitting a force along perpendicular axes such as parallel (mg·sin θ) and normal (mg·cos θ) to a slope.'},
          {term: 'Coefficient of Friction (μ)', meaning: 'Dimensionless ratio of friction force to normal contact force for two specific materials.'},
          {term: 'Impulse (F·Δt)', meaning: 'Force applied over a time interval, equal to the resulting change in momentum (Δp).'},
        ],
        practicalActivity: {
          title: 'Critical Slip-Angle Friction Lab',
          duration: '45 mins',
          summary:
            'Gradually tilt a board until a wooden block just begins to slide, measure the critical angle θ_c, and calculate static friction μ_s = tan(θ_c) across three surface pairs.',
        },
        knowledgeCheck: {
          prompt:
            'If you double the mass of a wooden block resting on a dry wooden ramp, does the critical tilt angle at which it starts sliding double, halve, or stay approximately the same?',
          answerExplanation:
            'It stays approximately the same: both the downhill component (mg·sin θ) and maximum static friction (μ_s·mg·cos θ) scale proportionally with mass, so m cancels out and tan(θ_c) = μ_s.',
        },
      },
    },
    relatedProjectSlugs: ['load-test-a-structural-truss-bridge'],
    relatedResourceSlugs: ['how-to-read-any-equation-like-a-sentence'],
    interactiveActivitySlots: [
      {
        id: 'slot-physics-inclined-plane',
        title: 'Inclined Plane Force & Friction Simulator',
        activityType: 'physics-simulation',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'available',
        summary:
          'Adjust ramp angle, object mass, surface friction, starting position, and planetary gravity to observe real-time motion and live force vectors.',
        interactiveVariables: [
          'Ramp Angle (θ)',
          'Object Mass (kg)',
          'Surface Friction (μ)',
          'Initial Position (m)',
          'Gravity (g)',
        ],
        existingHref: '/learn/physics#force-ramp-lab',
      },
    ],
  },

  {
    topicId: 'electricity',
    disciplineSlug: 'physics',
    title: 'Electricity, Voltage & Circuits',
    description:
      'How closed conductive loops, electrical pressure (voltage), current flow, and resistance work together to power safe devices.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Energy Transfer Basics',
        disciplineSlug: 'physics',
        topicId: 'energy',
        note: 'Treating a battery as an energy source clarifies what powers an LED or motor.',
      },
    ],
    coreConcepts: [
      'Complete closed loops vs. open switches',
      'Conductors vs. insulators',
      'Voltage as electrical pressure vs. current as charge flow',
      'Ohm’s Law and series vs. parallel circuit behavior',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'chemistry',
        connection: 'Electrochemical cells convert chemical energy inside batteries into electrical potential.',
      },
      {
        disciplineSlug: 'engineering',
        connection: 'Current-limiting resistors protect LEDs, and parallel wiring keeps household circuits independent.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Build and trace a complete closed path from a battery to a light and back, and identify why an open switch turns it off.',
        explanation:
          'Electricity needs an unbroken circular road—called a circuit—to travel from one end of a battery, through a small light, and back to the other end. Metal wires act like smooth highways (conductors), while plastic coating acts like guardrails (insulators) that keep electricity safely inside. Flipping a switch simply opens a tiny drawbridge in the road so the light turns off.',
        keyConceptTakeaway:
          'Electric devices work only when a complete conductive loop connects both ends of a safe power source.',
        keyTerms: [
          {term: 'Circuit', meaning: 'A complete closed loop that electricity can travel around.'},
          {term: 'Conductor', meaning: 'A material such as copper wire that lets electricity pass easily.'},
          {term: 'Insulator', meaning: 'A material such as plastic or rubber that blocks electricity for safety.'},
        ],
        practicalActivity: {
          title: 'Safe 3V Battery & Switch Loop Check',
          duration: '25 mins',
          summary:
            'Follow the beginner breadboard guide with 2×AA batteries, a protective resistor, a switch, and an LED to test what happens when any single wire is disconnected.',
        },
        knowledgeCheck: {
          prompt:
            'If a flashlight has fresh batteries and a working bulb, why does it stay dark when one battery is placed backward or the switch is open?',
          answerExplanation:
            'An open switch breaks the closed loop so charges cannot circulate, and a reversed battery pushes against the other cell instead of helping push charge around the loop.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Distinguish voltage (electrical pressure), current (flow rate), and resistance, and apply V = I · R to predict brightness changes.',
        explanation:
          'Think of a circuit like water in pipes: voltage (V) is the pump pressure pushing electric charges, current (I) is how much charge flows per second, and resistance (R) is a narrow pipe that slows the flow. Ohm’s Law (I = V / R) shows that adding a larger resistor reduces current and dims an LED, while wiring two bulbs in parallel gives each its own full-voltage path.',
        keyConceptTakeaway:
          'Voltage pushes, resistance restricts, and current is the resulting flow rate (I = V / R).',
        keyTerms: [
          {term: 'Voltage (V)', meaning: 'Electrical potential difference (pressure) between two points, measured in volts.'},
          {term: 'Current (I)', meaning: 'Rate of electric charge flow through a wire, measured in amperes (A or mA).'},
          {term: 'Resistance (R)', meaning: 'Opposition to current flow, measured in ohms (Ω).'},
        ],
        practicalActivity: {
          title: 'Resistor Brightness Comparison',
          duration: '45 mins',
          summary:
            'Swap 220 Ω, 470 Ω, and 1 kΩ resistors in a safe 3V LED breadboard circuit and compare LED brightness and measured voltage drops.',
        },
        knowledgeCheck: {
          prompt:
            'Why does connecting an LED directly across a 3V battery without a series resistor risk damaging it?',
          answerExplanation:
            'Once voltage exceeds the LED’s forward threshold (~1.9V), its internal resistance becomes very low; without a resistor to limit current, excessive current heats and burns out the LED.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Apply Kirchhoff’s loop and junction laws to calculate resistor sizing, power dissipation, and series-parallel load behavior.',
        explanation:
          'In real multi-component networks, Kirchhoff’s Voltage Law guarantees that voltage drops around any closed loop sum to the source voltage (V_source = V_resistor + V_LED), while Kirchhoff’s Current Law conserves charge at every junction. Sizing a protective resistor requires subtracting the LED forward drop first: R = (V_s − V_f) / I_target, and checking thermal power dissipation via P = I² · R. Household wiring uses parallel branches so each appliance sees constant line voltage while independent branch currents add at the breaker.',
        keyConceptTakeaway:
          'Kirchhoff’s conservation laws and electrical power (P = V·I = I²·R) govern circuit sizing, efficiency, and branch safety.',
        keyTerms: [
          {term: 'Forward Voltage (V_f)', meaning: 'Minimum voltage drop across a conducting diode/LED before substantial current flows.'},
          {term: 'Kirchhoff’s Voltage Law (KVL)', meaning: 'Total energy gained from sources equals total energy dropped across components in any closed loop.'},
          {term: 'Electrical Power (P)', meaning: 'Rate of energy conversion into light or heat, P = V · I (watts).'},
        ],
        practicalActivity: {
          title: 'Multi-Branch Circuit Voltage & Current Audit',
          duration: '60 mins',
          summary:
            'Measure open-circuit battery voltage vs. loaded terminal voltage across series and parallel LED branches, comparing measured currents against I = (V_s − V_f) / R predictions.',
        },
        knowledgeCheck: {
          prompt:
            'You power a red LED (V_f = 1.9V) from a 3.0V battery pack using a 220 Ω resistor. What current should flow, and why might your multimeter read slightly less?',
          answerExplanation:
            'Ideal current is I = (3.0V − 1.9V) / 220 Ω = 5.0 mA. Real readings often sit slightly lower due to battery internal resistance, ±5% resistor tolerance, and contact resistance.',
        },
      },
    },
    relatedProjectSlugs: [
      'build-a-simple-electric-circuit',
      'build-a-commutated-dc-electric-motor',
    ],
    relatedResourceSlugs: ['why-voltage-is-pressure-not-flow'],
    interactiveActivitySlots: [
      {
        id: 'slot-physics-dc-circuit-lab',
        title: 'Virtual DC Breadboard & Voltage-Drop Lab',
        activityType: 'virtual-laboratory',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Wire virtual batteries, switches, resistors, and LEDs in series or parallel while probing live voltage and current.',
        interactiveVariables: ['Source Voltage (V)', 'Resistance (Ω)', 'Series vs. Parallel Topology'],
      },
    ],
  },

  // ===========================================================================
  // 2. MATHEMATICS — Representative Topics (Algebra, Geometry & Statistics)
  // ===========================================================================
  {
    topicId: 'algebra',
    disciplineSlug: 'mathematics',
    title: 'Algebra, Equations & Functions',
    description:
      'How mathematical rules transform inputs into predictable outputs across visual pattern machines, tables, ordered pairs, and linear graphs y = mx + b.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Arithmetic, Ratios & Patterns',
        disciplineSlug: 'mathematics',
        topicId: 'arithmetic',
        note: 'Confidence with arithmetic operations and ratios enables symbolic unknowns and linear functions.',
      },
    ],
    coreConcepts: [
      'Input–output pattern rules and what stays constant vs. what changes',
      'Synchronized input–output tables and ordered pairs (x, y)',
      'Proportional relationships passing through (0, 0) vs. vertically shifted non-proportional lines',
      'Slope–intercept form y = mx + b, rate of change (rise/run), and axis intercepts',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'physics',
        connection: 'Constant-speed motion (d = vt + d₀) and Hooke’s Law (F = kx) are direct physical linear functions.',
      },
      {
        disciplineSlug: 'technology',
        connection: 'Software functions take typed inputs and apply deterministic rules to compute predictable outputs.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Use a pattern rule machine (like "Add 2" or "Multiply by 2") to predict outputs and spot steady step jumps in a number table.',
        explanation:
          'Imagine dropping a stack of blocks into a trusty pattern machine. If the machine’s rule is "Add 2", dropping in 3 blocks always gives 5 blocks, and dropping in 4 blocks always gives 6 blocks. Even before using letters in algebra, spotting what stays the same inside a rule lets you predict the very next output with total confidence.',
        keyConceptTakeaway:
          'A mathematical rule applies the exact same step to every input, creating a steady, predictable pattern of outputs.',
        keyTerms: [
          {term: 'Input', meaning: 'The starting number you drop into a pattern machine.'},
          {term: 'Pattern Rule', meaning: 'The fixed action—such as "Add 2" or "Multiply by 2"—that transforms every input.'},
          {term: 'Output', meaning: 'The result that comes out after applying the rule to the input.'},
        ],
        practicalActivity: {
          title: 'Test a Rule Machine in the Function & Pattern Explorer',
          duration: '10 mins',
          summary:
            'Open the Function & Pattern Explorer below in Explorer (8–10) mode, test "Add 2" and "Multiply by 2" for inputs 1–5, and predict the output for input 6 before revealing the result.',
        },
        knowledgeCheck: {
          prompt:
            'A number machine uses the rule "Multiply by 3". If you drop in 4 blocks, how many blocks come out?',
          answerExplanation:
            '12 blocks — because 3 equal groups of 4 blocks always make 12 blocks.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Connect multiplication-and-addition rules, editable input–output tables, ordered pairs (x, y), and proportional vs. non-proportional coordinate graphs.',
        explanation:
          'Every pair of numbers in an input–output table can be written as an ordered pair (x, y) and plotted on a coordinate grid. When a rule only multiplies the input (like Output = 2 × Input), the ratio y ÷ x stays constant and the line passes straight through the origin (0, 0). Adding a starting offset (like +1) lifts every point upward so the relationship is still linear, but no longer proportional.',
        keyConceptTakeaway:
          'Changing the multiplier tilts the line of plotted points; changing the starting offset shifts the entire line up or down.',
        keyTerms: [
          {term: 'Ordered Pair (x, y)', meaning: 'A matched input x and output y locating one exact point on the coordinate grid.'},
          {term: 'Proportional Relationship', meaning: 'A linear rule with zero starting offset that passes through (0, 0) and keeps y ÷ x constant.'},
          {term: 'Starting Offset', meaning: 'The output value when Input = 0, which determines where the line crosses the vertical y-axis.'},
        ],
        practicalActivity: {
          title: 'Compare Proportional vs. Shifted Lines Live',
          duration: '15 mins',
          summary:
            'Switch the Function & Pattern Explorer below to Discoverer (11–13) mode, compare y ÷ x for Output = 2 × Input + 1 versus Output = 2 × Input, and build a proportional rule passing through (0, 0) and (3, 6).',
        },
        knowledgeCheck: {
          prompt:
            'Does the rule Output = 3 × Input + 2 represent a proportional relationship? Explain using (0, 0).',
          answerExplanation:
            'No — when Input = 0, Output = 2, so the graph crosses (0, 2) instead of the origin (0, 0) and y ÷ x is not constant.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Analyze linear functions in slope–intercept form y = mx + b across equations, Δy / Δx tables, rise/run geometry, axis intercepts, and real-world rate models.',
        explanation:
          'In slope–intercept form y = mx + b, two parameters completely define any non-vertical line in the Cartesian plane. The slope m = Δy / Δx encodes both steepness and direction (positive rising, negative falling, zero horizontal), while the y-intercept b anchors the line at (0, b). Together they unify algebraic equations, tabular first differences, geometric rise/run triangles, and real-world constant-rate systems.',
        keyConceptTakeaway:
          'In y = mx + b, slope m pivots the line’s constant rate of change around (0, b), while intercept b translates the entire line vertically without changing its slope.',
        keyTerms: [
          {term: 'Slope (m)', meaning: 'The constant rate of change Δy / Δx (rise over run) between any two points on a linear function.'},
          {term: 'y-Intercept (b)', meaning: 'The y-coordinate where the graph crosses the y-axis at x = 0, written as (0, b).'},
          {term: 'x-Intercept', meaning: 'The point (−b / m, 0) where a non-horizontal line crosses the x-axis (where y = 0).'},
        ],
        practicalActivity: {
          title: 'Model Slopes, Intercepts & Real-World Linear Rates',
          duration: '20 mins',
          summary:
            'Open the Function & Pattern Explorer below in Innovator (14–16) mode with Slope Triangle and Axis Intercepts enabled, vary m and b against a reference line, and match a declining linear model through (0, 6) and (4, 0).',
        },
        knowledgeCheck: {
          prompt:
            'A linear function crosses (0, 6) and (4, 0). What are its slope m and slope–intercept equation?',
          answerExplanation:
            'Slope m = (0 − 6) / (4 − 0) = −1.5, and b = 6, giving y = −1.5x + 6.',
        },
      },
    },
    relatedProjectSlugs: ['explore-mathematical-patterns-in-nature'],
    relatedResourceSlugs: ['how-to-read-any-equation-like-a-sentence'],
    interactiveActivitySlots: [
      {
        id: 'slot-math-function-pattern-explorer',
        title: 'Function & Pattern Explorer',
        activityType: 'mathematical-exploration',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'available',
        existingHref: '/learn/mathematics#function-pattern-lab',
        summary:
          'Connect input–output number machines, editable tables, ordered pairs, proportional vs. non-proportional graphs, and linear functions y = mx + b live.',
        interactiveVariables: [
          'Input Value (x)',
          'Pattern Rule / Slope (m)',
          'Starting Offset / y-Intercept (b)',
          'Editable Table Inputs & Slope Triangle',
        ],
      },
    ],
  },
  {
    topicId: 'geometry',
    disciplineSlug: 'mathematics',
    title: 'Geometry, Shapes & Structural Rigidity',
    description:
      'How angles, symmetry, polygons, and spatial packing explain both natural growth patterns and strong human-made structures.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [],
    coreConcepts: [
      'Shape properties, symmetry, and tiling',
      'Triangle rigidity vs. quadrilateral flexing',
      'Angles, congruence, and area-to-perimeter efficiency',
      'Spiral packing geometry and trigonometric vector resolution',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'engineering',
        connection: 'Triangular trusses convert bending loads into strong axial compression and tension.',
      },
      {
        disciplineSlug: 'biology',
        connection: 'Hexagonal honeycombs minimize wax use and 137.5° leaf spacing maximizes sunlight capture.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Compare triangles and rectangles by hand to discover why triangles keep their shape under a push while squares lean sideways.',
        explanation:
          'Look closely at a bicycle frame, a roof, or a steel bridge—you will spot triangles everywhere! If you pin four craft sticks into a square and gently push a corner, the square squishes into a diamond without changing any stick’s length. Now pin three sticks into a triangle and push—it will not wobble unless a stick actually breaks. Nature uses smart shapes too: bees build six-sided hexagons because they fit together with zero wasted gaps.',
        keyConceptTakeaway:
          'Triangles stay rigid without wobbling, and hexagons tile flat surfaces tightly without empty gaps.',
        keyTerms: [
          {term: 'Polygon', meaning: 'A flat closed shape made of straight line segments, such as a triangle or hexagon.'},
          {term: 'Symmetry', meaning: 'Balanced shape repetition where one half mirrors or rotates neatly onto another.'},
        ],
        practicalActivity: {
          title: 'Straw Triangle vs. Square Rigidity Test',
          duration: '20 mins',
          summary:
            'Pin drinking straws or paper strips into a 3-sided triangle and a 4-sided square, push each gently, and add one diagonal brace to turn the wobbly square into two rigid triangles.',
        },
        knowledgeCheck: {
          prompt:
            'How can you stop a wooden rectangular gate from sagging diagonally using just one extra piece of wood?',
          answerExplanation:
            'Attach one diagonal brace from corner to opposite corner, splitting the flexible rectangle into two rigid triangles.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Use triangle congruence, angle sums, and Fibonacci spiral counts to connect geometric rules to bridges and plants.',
        explanation:
          'A triangle’s three side lengths uniquely lock all three interior angles—a property called Side-Side-Side (SSS) congruence. That geometric lock is why adding a diagonal strut braces any rectangular frame. In nature, geometry solves packing problems: counting clockwise and counter-clockwise spirals on pinecones or sunflowers reveals consecutive Fibonacci numbers (like 5 and 8, or 8 and 13) generated by turning each new seed by roughly 137.5°.',
        keyConceptTakeaway:
          'SSS congruence locks triangle angles rigidly, while irrational turning angles (~137.5°) prevent overlapping shadows in plant growth.',
        keyTerms: [
          {term: 'SSS Congruence', meaning: 'Rule stating that three fixed side lengths determine one unique triangle shape and angle set.'},
          {term: 'Tessellation', meaning: 'Covering a surface completely with repeating shapes leaving no overlaps or gaps.'},
          {term: 'Fibonacci Sequence', meaning: 'Number pattern (1, 1, 2, 3, 5, 8, 13...) where each term equals the sum of the two before it.'},
        ],
        practicalActivity: {
          title: 'Pinecone & Leaf Angle Pattern Survey',
          duration: '40 mins',
          summary:
            'Count opposing spirals on natural specimens and measure stem leaf divergence with a protractor following our Mathematical Patterns in Nature guide.',
        },
        knowledgeCheck: {
          prompt:
            'Why do plants avoid growing new leaves at simple angles like 90° or 120° around a stem?',
          answerExplanation:
            'At 90° or 120°, every 4th or 3rd leaf aligns directly above an older leaf, blocking sunlight; the 137.5° Golden Angle avoids repeating columns.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Model area-to-perimeter optimization, Golden Angle convergence, and geometric force projection in truss structures.',
        explanation:
          'Geometry becomes a quantitative optimization tool when combined with ratios and trigonometry. Among regular polygons that tile the plane (triangles, squares, hexagons), hexagons enclose the maximum area per unit perimeter, explaining why honeycomb cells minimize wax volume. In structural trusses made of equilateral 60° triangles, vertical support reaction R resolves along a diagonal bar into axial force F = R / sin(60°), allowing engineers to predict member stress before cutting materials.',
        keyConceptTakeaway:
          'Geometric invariants—perimeter optimization, irrational angle convergence (φ ≈ 1.618), and trigonometric force projection—govern both biological efficiency and civil safety.',
        keyTerms: [
          {term: 'Isoperimetric Efficiency', meaning: 'Maximizing enclosed area for a given boundary length (perimeter).'},
          {term: 'Golden Angle (≈137.508°)', meaning: '360° × (1 − 1/φ), the optimal divergence angle that maximizes uniform radial packing.'},
          {term: 'Axial Force Resolution', meaning: 'Computing tension or compression along an angled beam using sin θ and cos θ.'},
        ],
        practicalActivity: {
          title: '60° Truss Axial Force Calculation & Verification',
          duration: '50 mins',
          summary:
            'Calculate predicted diagonal tension/compression for a 60° Warren truss under 500 g and 1000 g mid-span loads, then test deflection on a physical model.',
        },
        knowledgeCheck: {
          prompt:
            'If a symmetrical bridge supports a 20 N center load (10 N at each end support) and its end diagonal meets the deck at 60°, what is the axial force in that diagonal member?',
          answerExplanation:
            'Vertical equilibrium gives F · sin(60°) = 10 N, so F = 10 / 0.866 ≈ 11.55 N of compression in the end diagonal.',
        },
      },
    },
    relatedProjectSlugs: [
      'explore-mathematical-patterns-in-nature',
      'load-test-a-structural-truss-bridge',
    ],
    relatedResourceSlugs: ['how-to-read-any-equation-like-a-sentence'],
    interactiveActivitySlots: [
      {
        id: 'slot-math-phyllotaxis-explorer',
        title: 'Golden Angle Spiral & Polygon Tiling Explorer',
        activityType: 'mathematical-exploration',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Vary seed divergence angles from 90° to 137.5° and compare polygon area-to-perimeter packing ratios live.',
        interactiveVariables: ['Divergence Angle (°)', 'Seed Count (n)', 'Polygon Sides'],
      },
    ],
  },

  {
    topicId: 'statistics',
    disciplineSlug: 'mathematics',
    title: 'Statistics, Measurement & Data Evidence',
    description:
      'How collecting, organizing, and comparing real measurements reveals trustworthy patterns while guarding against random noise.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Arithmetic & Comparisons',
        disciplineSlug: 'mathematics',
        topicId: 'arithmetic',
        note: 'Counting totals, computing averages, and comparing proportions underpin data analysis.',
      },
    ],
    coreConcepts: [
      'Tallying observations and visual bar charts',
      'Mean, median, and spread across repeated trials',
      'Distinguishing genuine patterns from random variation',
      'Correlation vs. causation and experimental uncertainty',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'technology',
        connection: 'Weather stations and environmental sensors generate time-series datasets that must be cleaned and summarized.',
      },
      {
        disciplineSlug: 'biology',
        connection: 'Field ecology and agricultural crop trials rely on comparing control vs. test group averages.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Collect simple daily measurements, organize them into a bar chart, and spot the highest, lowest, and most common values.',
        explanation:
          'When you watch the weather for just one afternoon, you only see one moment. If you measure rainfall or count sunny vs. cloudy days for a whole week and draw bars for each day, a clear picture appears! Charts let your eyes compare many observations at once so you do not have to guess from memory.',
        keyConceptTakeaway:
          'Recording observations in tables and bar charts makes everyday patterns easy to see and compare.',
        keyTerms: [
          {term: 'Data', meaning: 'Recorded facts or measurements collected from observing the real world.'},
          {term: 'Bar Chart', meaning: 'A picture using bars of different heights to compare amounts.'},
        ],
        practicalActivity: {
          title: '5-Day Classroom Weather Tally Chart',
          duration: '15 mins/day',
          summary:
            'Record daily shade temperature or wind speed rating at the same afternoon hour for 5 days and plot the results as a labeled hand-drawn bar graph.',
        },
        knowledgeCheck: {
          prompt:
            'Why is measuring rainfall over 7 days better than checking only Monday if you want to know whether this week was rainy?',
          answerExplanation:
            'One single day might happen to be unusually dry or stormy; several days of data show the true pattern of the week.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Compare mean, median, and range across repeated experimental trials to handle outliers honestly.',
        explanation:
          'In real experiments, repeating the same measurement three times rarely gives the exact same digit—a breeze, shaky ruler, or reaction delay creates small variation. Finding the mean (average) smooths out minor random wiggle, while checking the median protects you when one wild mistake (an outlier) would skew the average. Looking at the range tells you how consistent your measurements really were.',
        keyConceptTakeaway:
          'Repeated trials plus mean, median, and range separate real experimental trends from one-off measurement slips.',
        keyTerms: [
          {term: 'Mean', meaning: 'Sum of all measurements divided by the number of trials.'},
          {term: 'Median', meaning: 'The middle value when measurements are sorted from smallest to largest.'},
          {term: 'Outlier', meaning: 'An unusually high or low reading far from the rest of the dataset.'},
        ],
        practicalActivity: {
          title: 'Repeated Trial Reaction & Wind-Spin Log',
          duration: '30 mins',
          summary:
            'Count cup-anemometer spins for five 30-second trials, compute the mean, median, and range, and inspect why individual trials differ slightly.',
        },
        knowledgeCheck: {
          prompt:
            'Four distance trials read 20 cm, 21 cm, 20 cm, and 45 cm (because the tape slipped). Which gives a fairer center—the mean or the median?',
          answerExplanation:
            'The median (20.5 cm) represents the true measurement far better than the mean (26.5 cm), which is pulled upward by the single tape-slip outlier.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Evaluate sample size, spread, percentage error, and the difference between correlation and causation in scientific datasets.',
        explanation:
          'Two variables can rise and fall together without one causing the other—for instance, both ice-cream sales and afternoon fan power rise in May because a third confounding variable (hot weather) drives both. Quantitative scientists test claims by reporting variance/spread alongside averages, computing percentage deviation against theoretical models, and requiring controlled mechanisms rather than coincidence before declaring cause and effect.',
        keyConceptTakeaway:
          'Statistical rigor pairs central tendency with spread, sample-size awareness, and controlled causal testing.',
        keyTerms: [
          {term: 'Confounding Variable', meaning: 'A hidden third factor that influences both measured variables, creating a misleading correlation.'},
          {term: 'Percentage Error', meaning: '|Measured − Expected| / |Expected| × 100%, quantifying deviation from a model.'},
          {term: 'Signal vs. Noise', meaning: 'Separating genuine systematic effects from random measurement fluctuation.'},
        ],
        practicalActivity: {
          title: 'Sensor Calibration Error Analysis',
          duration: '45 mins',
          summary:
            'Compare 10 ultrasonic or weather-station readings against a physical meter stick or reference gauge, plotting residual errors to identify systematic offset vs. random noise.',
        },
        knowledgeCheck: {
          prompt:
            'A student notices that days with higher river salinity also have higher afternoon temperatures and concludes heat creates salt. What statistical fallacy is this?',
          answerExplanation:
            'Confusing correlation with causation: dry-season weather brings both higher temperatures and lower freshwater river discharge, which allows tidal seawater to intrude farther inland.',
        },
      },
    },
    relatedProjectSlugs: [
      'build-a-simple-weather-station',
      'microcontroller-ultrasonic-distance-logger',
    ],
    relatedResourceSlugs: [
      'how-to-design-a-fair-scientific-experiment',
      'how-to-read-any-equation-like-a-sentence',
    ],
    interactiveActivitySlots: [
      {
        id: 'slot-math-data-noise-visualizer',
        title: 'Signal, Outliers & Sample-Size Visualizer',
        activityType: 'interactive-visualization',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Add noisy trial points or outliers interactively to watch mean, median, and trend lines respond in real time.',
        interactiveVariables: ['Sample Size (N)', 'Noise Level', 'Outlier Toggle'],
      },
    ],
  },

  // ===========================================================================
  // 3. CHEMISTRY — Representative Topics (Chemical Bonding & Chemical Reactions)
  // ===========================================================================
  {
    topicId: 'chemical-bonding',
    disciplineSlug: 'chemistry',
    title: 'Chemical Bonding, Water & Floating Ice',
    description:
      'How atoms hold together—and how attractions between water molecules explain dissolving, surface tension, and why ice floats.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Materials & States of Matter',
        disciplineSlug: 'chemistry',
        topicId: 'materials',
        note: 'Comparing solids, liquids, and dissolving gives concrete anchors before studying molecular bonds.',
      },
    ],
    coreConcepts: [
      'Tiny invisible particles forming everyday solids and liquids',
      'Polar water molecules and hydrogen-bond attraction',
      'Open hexagonal ice lattice vs. dense liquid water',
      'Ionic vs. covalent bonding and macroscopic material properties',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'physics',
        connection: 'Density (ρ = m/V) and Archimedes’ buoyancy explain why less-dense ice floats on liquid water.',
      },
      {
        disciplineSlug: 'biology',
        connection: 'Floating winter ice insulates lakes below, allowing fish and aquatic ecosystems to survive freezing winters.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Explain in everyday words why solid ice floats on liquid water even though most other solids sink in their liquids.',
        explanation:
          'Everything around you—water, ice, salt, and air—is made of unimaginably tiny building blocks called molecules. In liquid water, water molecules slide right past each other and pack closely together. When water freezes into ice, the molecules hold hands in neat six-sided rings with tiny empty spaces inside. Because ice spreads out into more space with the same weight, it is lighter for its size and floats on top!',
        keyConceptTakeaway:
          'Frozen water molecules lock into open rings with extra empty space, making ice float on liquid water.',
        keyTerms: [
          {term: 'Molecule', meaning: 'A tiny group of atoms joined together—like one drop of water made of billions of water molecules.'},
          {term: 'Float vs. Sink', meaning: 'Objects that are lighter for their size than water float; heavier ones sink.'},
        ],
        practicalActivity: {
          title: 'Floating Ice & Freezing Expansion Check',
          duration: '20 mins',
          summary:
            'Explore the live IceFloatLab on the homepage and test an ice cube in cold water vs. cooking oil (with adult help) to see how density decides floating.',
        },
        knowledgeCheck: {
          prompt:
            'If you freeze a completely full, tightly sealed plastic water bottle, why does the bottle bulge outward?',
          answerExplanation:
            'As liquid water turns into ice, its molecules arrange into an open ring structure that takes up more space than liquid water.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Compare ionic crystals (like salt) with polar covalent molecules (like water) and link hydrogen bonding to ice density.',
        explanation:
          'Atoms bond in two primary ways: transferring electrons to form charged ions (like table salt, NaCl) or sharing electrons in covalent bonds (like water, H₂O). Because oxygen pulls shared electrons slightly harder than hydrogen, each water molecule acts like a tiny magnet with a slightly negative oxygen side and positive hydrogen tips. Those weak attractions—hydrogen bonds—hold liquid water tightly, then snap into a rigid hexagonal lattice at 0 °C whose density (0.917 g/cm³) is lower than liquid water (1.000 g/cm³).',
        keyConceptTakeaway:
          'Water’s uneven electron sharing creates hydrogen bonds that lock ice into a low-density hexagonal crystal.',
        keyTerms: [
          {term: 'Covalent Bond', meaning: 'A chemical bond formed when atoms share electrons.'},
          {term: 'Ionic Bond', meaning: 'Electrical attraction between positively and negatively charged ions (as in NaCl).'},
          {term: 'Hydrogen Bond', meaning: 'Attraction between a slightly positive hydrogen atom on one polar molecule and a negative atom (like oxygen) on another.'},
        ],
        practicalActivity: {
          title: 'Polar Water vs. Salt & Oil Mixing Comparison',
          duration: '30 mins',
          summary:
            'Test how table salt and cooking oil behave when stirred into warm water, linking salt dissociation to water’s polarity and comparing with the interactive IceFloatLab.',
        },
        knowledgeCheck: {
          prompt:
            'Why does table salt dissolve readily in water while cooking oil separates into a floating layer?',
          answerExplanation:
            'Polar water molecules attract and surround charged Na⁺ and Cl⁻ ions, pulling the salt crystal apart; nonpolar oil molecules do not attract water molecules strongly enough to break water’s hydrogen-bond network.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Relate electronegativity differences, tetrahedral bond angles (104.5° vs. 109.5°), and intermolecular forces to melting points, buoyancy, and evaporative cooling.',
        explanation:
          'Macroscopic properties emerge directly from bond geometry and intermolecular energy. Electronegativity difference governs the continuum from nonpolar covalent to polar covalent to ionic lattices. In water, lone pairs compress the H–O–H bond angle to 104.5°, yielding a strong dipole and high latent heat of vaporization (driving evaporative cooling in clay pitchers). Upon freezing, directional hydrogen bonds enforce an open tetrahedral coordination (109.5°), expanding molar volume by ~9% so ρ_ice/ρ_water ≈ 0.917—leaving ~92% of an iceberg submerged under Archimedes’ principle.',
        keyConceptTakeaway:
          'Electronegativity, molecular geometry, and directional hydrogen bonding quantitatively determine phase density, solubility, and latent heat.',
        keyTerms: [
          {term: 'Electronegativity', meaning: 'An atom’s tendency to attract shared electrons within a chemical bond.'},
          {term: 'Tetrahedral Lattice', meaning: '3D network where each oxygen coordinates four neighbors via two covalent and two hydrogen bonds.'},
          {term: 'Latent Heat of Vaporization', meaning: 'Energy needed to overcome intermolecular attractions so liquid molecules escape into gas.'},
        ],
        practicalActivity: {
          title: 'Buoyant Fraction & Evaporative Cooling Investigation',
          duration: '45 mins',
          summary:
            'Use IceFloatLab to measure submerged ice fraction across freshwater and saline water densities, then compare thermometer cooling on dry vs. wet-cloth bulbs.',
        },
        knowledgeCheck: {
          prompt:
            'Why does an ice cube float slightly higher out of salty seawater (ρ ≈ 1.025 g/cm³) than out of fresh tap water (ρ ≈ 1.000 g/cm³)?',
          answerExplanation:
            'Submerged fraction equals ρ_ice / ρ_fluid. Increasing fluid density reduces the displaced volume needed to equal the ice’s weight (0.917 / 1.025 ≈ 89.5% vs. 91.7%).',
        },
      },
    },
    relatedProjectSlugs: ['explore-water-filtration'],
    relatedResourceSlugs: [
      'why-clay-pitchers-cool-water-and-monsoon-air-feels-heavy',
    ],
    interactiveActivitySlots: [
      {
        id: 'slot-chem-states-of-matter',
        title: 'States of Matter & Molecular Motion Lab',
        activityType: 'chemistry-demonstration',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'available',
        existingHref: '/learn/chemistry#states-of-matter-lab',
        summary:
          'Interactive 2D molecular thermal chamber exploring solid, liquid, and gas particle behavior, heating/cooling curves, latent-heat plateaus, surface evaporation vs. bulk boiling, and low-pressure sublimation.',
        interactiveVariables: [
          'Initial State (Solid / Liquid / Gas)',
          'Thermal Plate (Heat / Hold / Cool)',
          'Temperature (−40 °C to 140 °C)',
          'Heating / Cooling Rate',
          'External Pressure Regime (1.0 atm vs. 0.0026 atm)',
        ],
      },
      {
        id: 'slot-chem-ice-float-lab',
        title: 'IceFloatLab — Molecular Lattice & Buoyancy Visualizer',
        activityType: 'interactive-visualization',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'available',
        existingHref: '/#how-learning-happens',
        summary:
          'Existing interactive simulation demonstrating how water’s hexagonal hydrogen-bond lattice lowers density and causes ice to float.',
        interactiveVariables: ['Temperature / Phase State', 'Lattice Packing', 'Buoyancy Depth'],
      },
      {
        id: 'slot-chem-polarity-dissolver',
        title: 'Molecular Polarity & Salt Dissolution Demo',
        activityType: 'chemistry-demonstration',
        targetAgeGroups: ['discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Interactive molecular view comparing how polar water molecules hydrate ionic salt crystals vs. non-polar oils.',
        interactiveVariables: ['Solute Type (Salt / Sugar / Oil)', 'Water Temperature'],
      },
    ],
  },

  {
    topicId: 'chemical-reactions',
    disciplineSlug: 'chemistry',
    title: 'Chemical Reactions & Conservation of Matter',
    description:
      'How substances rearrange into new materials during reactions, why total mass stays conserved, and what controls reaction speed.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Materials & Everyday Properties',
        disciplineSlug: 'chemistry',
        topicId: 'materials',
        note: 'Spotting physical changes (like melting) prepares learners to recognize true chemical transformations.',
      },
    ],
    coreConcepts: [
      'Physical changes vs. chemical changes',
      'Signs of a reaction (gas bubbles, color shift, temperature change)',
      'Conservation of mass and atom rearrangement',
      'Collision rate, surface area, temperature, and catalysts',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'biology',
        connection: 'Enzymes act as biological catalysts inside cells to run reactions safely at body temperature.',
      },
      {
        disciplineSlug: 'engineering',
        connection: 'Water purification, battery cells, and clean-energy storage rely on controlled chemical reactions.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Tell the difference between a physical change (like melting ice) and a chemical reaction that creates a brand-new substance.',
        explanation:
          'If you tear paper or melt an ice cube, it looks different, but it is still paper or water—that is a physical change. When you mix baking soda with vinegar, fizzing bubbles rush out and the mixture feels cooler because a brand-new invisible gas is created! Whenever original ingredients rearrange to make something new, a chemical reaction has happened.',
        keyConceptTakeaway:
          'Physical changes alter shape or state; chemical reactions rearrange ingredients into brand-new substances.',
        keyTerms: [
          {term: 'Physical Change', meaning: 'A change in size, shape, or state (solid/liquid) that does not make a new substance.'},
          {term: 'Chemical Reaction', meaning: 'A process where starting substances turn into one or more new substances.'},
        ],
        practicalActivity: {
          title: 'Safe Kitchen Fizz & Melt Comparison',
          duration: '20 mins',
          summary:
            'With adult supervision, compare melting an ice cube in a saucer against mixing a spoon of baking soda with vinegar in a cup, noting bubbles and temperature feel.',
        },
        knowledgeCheck: {
          prompt:
            'Is rust forming on a wet iron nail a physical change or a chemical reaction? How can you tell?',
          answerExplanation:
            'It is a chemical reaction because iron combines with oxygen and water to form flaky orange rust—a new substance with different color and strength.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Explain why total mass stays conserved in closed reactions and test how temperature or particle size changes reaction speed.',
        explanation:
          'Chemical reactions never create or destroy atoms—they simply break existing bonds in reactants and rearrange the same atoms into products. That is the Law of Conservation of Mass. Even when gas escapes from an open beaker and the cup seems lighter, trapping the gas in a balloon shows the total mass never changed. Crushing a solid into smaller pieces or warming the liquid makes particles collide more often, speeding up the reaction.',
        keyConceptTakeaway:
          'Atoms are rearranged, never lost (conservation of mass), and faster, more frequent collisions speed up reactions.',
        keyTerms: [
          {term: 'Reactants & Products', meaning: 'Starting substances that react together and the new substances formed.'},
          {term: 'Conservation of Mass', meaning: 'Total mass of reactants equals total mass of products in a closed system.'},
          {term: 'Surface Area', meaning: 'Exposed outer area of a solid; smaller crushed pieces expose more surface for reaction.'},
        ],
        practicalActivity: {
          title: 'Closed-Balloon Conservation & Surface-Area Test',
          duration: '35 mins',
          summary:
            'Compare fizzing speed of a whole vs. crushed effervescent tablet in cold vs. warm water while keeping water volume identical.',
        },
        knowledgeCheck: {
          prompt:
            'Why does powdered sugar or crushed chalk react much faster in vinegar than a single solid lump of the same mass?',
          answerExplanation:
            'Crushing increases exposed surface area, letting far more vinegar molecules collide with solid particles at the same time.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Analyze activation energy, reaction kinetics, balanced stoichiometry, and how catalysts accelerate reactions without being consumed.',
        explanation:
          'For two colliding molecules to react, they must collide with correct orientation and energy exceeding the activation energy barrier (E_a). Raising temperature increases both collision frequency and the fraction of molecules above E_a. Catalysts—such as catalytic converters or biological enzymes—provide an alternative reaction pathway with a lower E_a, dramatically raising reaction rate while emerging unchanged at the end of each cycle. Balanced equations ensure stoichiometric conservation of every element and charge.',
        keyConceptTakeaway:
          'Reaction rate depends on collision energy relative to activation energy (E_a); catalysts lower E_a without altering equilibrium products.',
        keyTerms: [
          {term: 'Activation Energy (E_a)', meaning: 'Minimum kinetic energy colliding particles need to break initial bonds and react.'},
          {term: 'Catalyst', meaning: 'A substance that lowers activation energy to speed up a reaction without being permanently consumed.'},
          {term: 'Stoichiometry', meaning: 'Quantitative mass and mole balance between reactants and products.'},
        ],
        practicalActivity: {
          title: 'Temperature-Rate Curve & Water Adsorption Comparison',
          duration: '45 mins',
          summary:
            'Measure reaction completion times across three controlled water temperatures (15 °C, 30 °C, 45 °C) and compare chemical adsorption vs. physical straining in the Water Filtration guide.',
        },
        knowledgeCheck: {
          prompt:
            'Does adding a catalyst increase the total amount of product you can make from a fixed amount of reactants, or does it change how fast the reaction reaches completion?',
          answerExplanation:
            'It increases how fast the reaction proceeds by lowering activation energy; the maximum theoretical yield is still set by the limiting reactant.',
        },
      },
    },
    relatedProjectSlugs: ['explore-water-filtration'],
    relatedResourceSlugs: ['why-clean-looking-water-can-still-be-unsafe'],
    interactiveActivitySlots: [
      {
        id: 'slot-chem-collision-rates',
        title: 'Reaction Rate & Catalyst Collision Lab',
        activityType: 'chemistry-demonstration',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Control temperature, particle size, and catalyst presence to watch successful particle collisions and reaction curves.',
        interactiveVariables: ['Temperature (°C)', 'Particle Size', 'Catalyst Toggle'],
      },
    ],
  },

  // ===========================================================================
  // 4. BIOLOGY & LIFE SCIENCE — Representative Topics (Cells & Ecology)
  // ===========================================================================
  {
    topicId: 'cells',
    disciplineSlug: 'biology',
    title: 'Living Cells, Membranes & Osmosis',
    description:
      'How microscopic cells act as organized living units and regulate water movement to keep plants upright and bodies healthy.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [],
    coreConcepts: [
      'All living things are built from microscopic cells',
      'Cell membrane as a selective boundary',
      'Plant cell wall, stomata, and water firmness (turgor)',
      'Osmotic water-potential gradients and salinity stress',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'chemistry',
        connection: 'Dissolved salt and sugar concentrations drive water diffusion across semi-permeable membranes.',
      },
      {
        disciplineSlug: 'physics',
        connection: 'Optical lenses and compound microscopes magnify micron-scale cell structures.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Recognize that plants and animals are built from tiny living units called cells that need water to stay firm and alive.',
        explanation:
          'Just as a brick house is built from thousands of bricks, every leaf, tree, fish, and person is built from millions of tiny living building blocks called cells. You need a microscope to see them, but you can see their teamwork every day: when a houseplant’s cells are full of water, the leaves stand tall and crisp; when the soil dries out, the cells lose water and the plant droops.',
        keyConceptTakeaway:
          'Cells are the tiny living building blocks of all organisms, and plant cells stay firm when filled with water.',
        keyTerms: [
          {term: 'Cell', meaning: 'The smallest living building block of plants, animals, and microbes.'},
          {term: 'Microscope', meaning: 'A lens tool that makes tiny invisible objects look big enough to study.'},
        ],
        practicalActivity: {
          title: 'Crisp vs. Wilted Vegetable Water Test',
          duration: '30 mins (plus soak)',
          summary:
            'Place two slices of carrot or spinach leaves—one in plain tap water and one in salty water—and observe which stays crisp and which goes limp.',
        },
        knowledgeCheck: {
          prompt:
            'Why does a slightly wilted leafy green become crisp again after sitting in a bowl of fresh cold water?',
          answerExplanation:
            'Fresh water moves back into the plant’s tiny cells, filling them up so the leaves become firm and upright again.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Explain how a semi-permeable cell membrane controls osmosis and how leaf stomata balance water loss and gas exchange.',
        explanation:
          'Every cell is wrapped in a thin, semi-permeable membrane that lets water pass through easily while blocking larger dissolved molecules like salt or sugar. Through osmosis, water naturally moves from where water is more abundant (fresh water) toward where more dissolved solutes sit (salty water). On plant leaves, tiny adjustable pores called stomata open when guard cells fill with water and close when water runs low to prevent drying out.',
        keyConceptTakeaway:
          'Osmosis moves water across a semi-permeable membrane toward higher solute concentration, regulating cell firmness and leaf stomata.',
        keyTerms: [
          {term: 'Semi-Permeable Membrane', meaning: 'A thin barrier that lets small molecules like water cross while restricting larger solutes.'},
          {term: 'Osmosis', meaning: 'Natural movement of water across a membrane from low-solute to high-solute regions.'},
          {term: 'Stomata', meaning: 'Microscopic leaf pores flanked by guard cells that control gas exchange and water vapor loss.'},
        ],
        practicalActivity: {
          title: 'Potato Strip Osmosis & Leaf Stomata Lab',
          duration: '45 mins',
          summary:
            'Measure potato strip length and firmness in 0% vs. 10% salt water and inspect leaf pores using our Leaf Stomata Microscopy & Osmosis guide.',
        },
        knowledgeCheck: {
          prompt:
            'What happens to a plant’s root cells if coastal floodwater makes the surrounding soil much saltier than the inside of the roots?',
          answerExplanation:
            'Water moves out of the root cells into the saltier soil by osmosis, causing the plant to lose turgor pressure and wilt even though the ground is wet.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Quantify isotonic equilibrium, turgor pressure vs. plasmolysis, and stomatal conductance trade-offs in agricultural crops.',
        explanation:
          'Water transport across cell membranes follows water potential gradients (Ψ = Ψ_s + Ψ_p), where dissolved solutes lower solute potential (Ψ_s) and rigid plant cell walls generate positive hydrostatic turgor pressure (Ψ_p). In hypotonic media, cells become turgid; in hypertonic saline soils, water efflux triggers plasmolysis as the membrane pulls away from the cell wall. By testing tissue mass change across graded NaCl concentrations (0%–10%), learners can interpolate the exact isotonic concentration where net water flux equals zero—directly modeling crop salinity tolerance.',
        keyConceptTakeaway:
          'Water potential gradients (Ψ = Ψ_s + Ψ_p) quantitatively govern turgor, plasmolysis, and coastal crop survival.',
        keyTerms: [
          {term: 'Turgor Pressure', meaning: 'Internal fluid pressure pushing a hydrated plant cell membrane against its rigid cell wall.'},
          {term: 'Plasmolysis', meaning: 'Shrinkage of a plant cell membrane away from its cell wall due to osmotic water loss.'},
          {term: 'Isotonic Point', meaning: 'External solute concentration at which net osmotic water movement across a membrane is zero.'},
        ],
        practicalActivity: {
          title: 'Isotonic Concentration Curve Determination',
          duration: '60 mins',
          summary:
            'Soak matched potato cylinders in 0%, 2%, 4%, 6%, and 10% NaCl solutions, plot % length/mass change vs. salinity, and locate the zero-crossing isotonic point.',
        },
        knowledgeCheck: {
          prompt:
            'Why can a plant cell survive in pure distilled water without bursting, whereas a red blood cell placed in distilled water swells and bursts?',
          answerExplanation:
            'Plant cells have a rigid cellulose cell wall that builds opposing turgor pressure to stop further net water inflow; animal red blood cells lack a cell wall.',
        },
      },
    },
    relatedProjectSlugs: ['leaf-stomata-microscopy-and-osmosis'],
    relatedResourceSlugs: ['why-clean-looking-water-can-still-be-unsafe'],
    interactiveActivitySlots: [
      {
        id: 'slot-bio-osmosis-membrane',
        title: 'Interactive Cell Membrane, Diffusion & Osmosis Lab',
        activityType: 'biological-model',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'available',
        existingHref: '/learn/biology#cell-membrane-lab',
        summary:
          'Manipulate intracellular and extracellular solute concentrations, water availability, membrane permeability, and simulation speed to observe diffusion, osmosis, tonicity, and dynamic equilibrium live.',
        interactiveVariables: [
          'Inside Solute (%)',
          'Outside Solute (%)',
          'Water Availability',
          'Membrane Permeability',
          'Simulation Speed',
        ],
      },
    ],
  },

  {
    topicId: 'ecology',
    disciplineSlug: 'biology',
    title: 'Ecosystems, Food Webs & Environmental Balance',
    description:
      'How sunlight, water, soil microbes, plants, and animals form connected webs where changing one factor ripples across an entire habitat.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [],
    coreConcepts: [
      'Habitats, producers, consumers, and decomposers',
      'Interconnected food webs vs. single chains',
      'Energy flow and nutrient cycling',
      'Keystone species, abiotic shifts, and ecosystem resilience',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'chemistry',
        connection: 'Water salinity, dissolved oxygen, and soil nitrogen chemistry shape which organisms can thrive.',
      },
      {
        disciplineSlug: 'mathematics',
        connection: 'Population graphs and ratios track predator-prey balance and biodiversity trends.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Trace how energy moves from sunlight to plants, plant-eaters, predators, and soil decomposers in a local habitat.',
        explanation:
          'Every pond, garden, or forest is like a busy neighborhood called an ecosystem. Green plants catch sunlight to make food, insects and small animals eat the plants, larger animals eat smaller ones, and tiny earthworms and soil microbes recycle fallen leaves back into rich soil. Because everyone depends on someone else, keeping water and soil clean helps the whole neighborhood thrive.',
        keyConceptTakeaway:
          'Sunlight powers plants, which feed animals, while decomposers recycle waste back into soil to restart the cycle.',
        keyTerms: [
          {term: 'Habitat', meaning: 'The natural home where a plant or animal finds food, water, and shelter.'},
          {term: 'Food Chain', meaning: 'A path showing how energy passes from sunlight to plants and then to animals.'},
          {term: 'Decomposer', meaning: 'Organisms like worms, fungi, and soil bacteria that turn dead leaves back into nutrients.'},
        ],
        practicalActivity: {
          title: 'Neighborhood Micro-Habitat Map',
          duration: '25 mins',
          summary:
            'Observe a small patch of garden, courtyard, or park for 10 minutes, listing plants (producers), insects/birds (consumers), and soil recyclers, then draw arrows showing who depends on whom.',
        },
        knowledgeCheck: {
          prompt:
            'What would happen to a forest floor over several years if all decomposers (fungi, worms, and soil bacteria) disappeared?',
          answerExplanation:
            'Dead leaves and branches would pile up without breaking down, and soil would run out of recycled nutrients needed for new plants to grow.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Compare food webs with food chains and explain how abiotic factors like water salinity, temperature, and rainfall affect populations.',
        explanation:
          'Real ecosystems are tangled food webs rather than single straight chains—most animals eat more than one food source and share predators. Ecosystems also depend on non-living (abiotic) conditions such as water cleanliness, salinity, temperature, and dissolved oxygen. In river deltas and mangroves, even a modest shift in water salinity or pollution alters plant growth first, which ripples upward to fish, birds, and farming communities.',
        keyConceptTakeaway:
          'Living populations interact with non-living water, soil, and climate factors across interconnected food webs.',
        keyTerms: [
          {term: 'Food Web', meaning: 'Overlapping network of feeding relationships across an ecosystem.'},
          {term: 'Abiotic Factors', meaning: 'Non-living physical and chemical conditions like sunlight, water salinity, and temperature.'},
          {term: 'Biodiversity', meaning: 'The variety of different living species sharing an ecosystem.'},
        ],
        practicalActivity: {
          title: 'Abiotic Ripple-Effect Case Analysis',
          duration: '35 mins',
          summary:
            'Map a river-pond food web (algae → small fish → larger fish → heron) and trace what happens to every level if muddy runoff blocks sunlight or excess fertilizer causes an algal bloom.',
        },
        knowledgeCheck: {
          prompt:
            'Why is an ecosystem with high biodiversity generally better at recovering from a disease or drought than a field planted with only one crop variety?',
          answerExplanation:
            'When many species and varieties exist, some are naturally more tolerant of drought or disease and keep ecological functions running while others recover.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Model trophic energy efficiency (~10% rule), keystone species cascades, and environmental monitoring metrics in river and mangrove systems.',
        explanation:
          'At each trophic transfer, roughly 90% of chemical energy is dissipated as metabolic heat and respiration, leaving only ~10% to build biomass at the next level—explaining why apex predator populations are always small and sensitive to disruption. Removing a keystone species triggers a trophic cascade that restructures the entire habitat. Quantitative ecology pairs population counts with abiotic telemetry (salinity, pH, turbidity, rainfall) to forecast tipping points in deltaic wetlands and coastal agriculture.',
        keyConceptTakeaway:
          'Trophic energy pyramids, keystone cascades, and quantitative abiotic monitoring explain ecosystem carrying capacity and resilience.',
        keyTerms: [
          {term: 'Trophic Efficiency', meaning: 'Percentage of energy transferred from one feeding level to the next (typically ~10%).'},
          {term: 'Keystone Species', meaning: 'A species whose ecological impact is disproportionately large relative to its population size.'},
          {term: 'Trophic Cascade', meaning: 'Chain reaction across multiple food-web levels triggered by changing a key population.'},
        ],
        practicalActivity: {
          title: 'Local Weather & Habitat Stress Correlation Log',
          duration: '50 mins',
          summary:
            'Combine rainfall/temperature logs from a simple weather station with plant leaf/soil observations to evaluate how seasonal dry spells affect local vegetation.',
        },
        knowledgeCheck: {
          prompt:
            'Using the ~10% trophic energy transfer rule, why can an estuary support far more kilograms of plant-eating fish than top-level predatory fish?',
          answerExplanation:
            'Each step up the food web loses ~90% of energy to respiration and waste, so sustaining 1 kg of top predators requires roughly 10 kg of mid-level fish and 100 kg of primary producers.',
        },
      },
    },
    relatedProjectSlugs: [
      'leaf-stomata-microscopy-and-osmosis',
      'build-a-simple-weather-station',
    ],
    relatedResourceSlugs: ['why-clean-looking-water-can-still-be-unsafe'],
    interactiveActivitySlots: [
      {
        id: 'slot-bio-river-ecosystem-sim',
        title: 'River Delta Food Web & Salinity Balance Model',
        activityType: 'biological-model',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Adjust sunlight, rainfall, salinity, and species counts to observe population ripples across a mangrove-river web.',
        interactiveVariables: ['Water Salinity', 'Sunlight Clarity', 'Keystone Population'],
      },
    ],
  },

  // ===========================================================================
  // 5. TECHNOLOGY & COMPUTING — Representative Topics (Programming & Algorithms)
  // ===========================================================================
  {
    topicId: 'programming',
    disciplineSlug: 'technology',
    title: 'Programming, Logic & Step-by-Step Control',
    description:
      'How exact step-by-step instructions, decisions, loops, and sensor inputs tell computers and microcontrollers what to do.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [],
    coreConcepts: [
      'Ordered sequences and unambiguous instructions',
      'Loops (repetition) and if-then decisions',
      'Variables, inputs, outputs, and debugging',
      'Modular functions, sensor thresholds, and edge-case testing',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'mathematics',
        connection: 'Variables, inequalities (<, >), and logical conditions express exact mathematical rules.',
      },
      {
        disciplineSlug: 'engineering',
        connection: 'Microcontroller code converts sensor measurements into LED alerts, pumps, or robotic control.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Write clear ordered steps with simple repeats and "if" rules, and fix mistakes (debug) when an instruction goes wrong.',
        explanation:
          'A computer is very fast, but it cannot guess what you meant—it follows your instructions literally, one step at a time! Writing a program is like giving directions to a robot friend: "Walk 3 steps forward. IF you see a wall, turn right. Repeat 4 times." When the robot bumps into something unexpected, finding and fixing the mistaken step is called debugging.',
        keyConceptTakeaway:
          'Programs combine exact order (sequence), repeats (loops), and simple choices (if-then) to guide a machine.',
        keyTerms: [
          {term: 'Sequence', meaning: 'Putting steps in the exact order they must happen.'},
          {term: 'Loop', meaning: 'Repeating a group of steps automatically without rewriting them.'},
          {term: 'Debugging', meaning: 'Finding and fixing a mistake in your instructions.'},
        ],
        practicalActivity: {
          title: 'Grid-Maze Human Robot Challenge',
          duration: '20 mins',
          summary:
            'Write 6–8 arrow instructions on paper to guide a partner across a taped floor grid around a chair obstacle, then debug any step that misses the target.',
        },
        knowledgeCheck: {
          prompt:
            'Why does the order of steps matter if you tell a robot "1. Pour water, 2. Open bottle cap" instead of "1. Open bottle cap, 2. Pour water"?',
          answerExplanation:
            'Computers execute instructions in strict sequence without common sense, so pouring before opening the cap fails.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Use variables, sensor thresholds, and conditional branches (if / else if / else) to turn real measurements into automated actions.',
        explanation:
          'Real programs do not just repeat the same fixed path—they store changing measurements inside named containers called variables (like `distanceCm = 24`) and make decisions using conditional logic. For example, a water-tank monitor reads sensor distance and checks: IF distance < 15 cm, turn on the green "Full" LED; ELSE IF distance < 50 cm, turn on yellow; ELSE turn on red to warn the tank is low.',
        keyConceptTakeaway:
          'Variables hold live measurements while conditional branches (if/else) turn those measurements into smart automated actions.',
        keyTerms: [
          {term: 'Variable', meaning: 'A named storage slot holding a value that can change while a program runs.'},
          {term: 'Conditional (If / Else)', meaning: 'A decision rule that runs different instructions depending on whether a test is true or false.'},
          {term: 'Threshold', meaning: 'A chosen cutoff number that triggers an action or alert.'},
        ],
        practicalActivity: {
          title: 'Smart Irrigation Decision Flowchart',
          duration: '30 mins',
          summary:
            'Design an if/else flowchart using soil moisture and rain forecast variables so a garden pump waters crops only when soil is dry and rain is not expected.',
        },
        knowledgeCheck: {
          prompt:
            'In a water-level monitor, what happens if your code checks `if (cm < 50)` before `if (cm < 15)` using `else if`?',
          answerExplanation:
            'A reading of 10 cm satisfies `< 50` first and never reaches the `< 15` branch—showing why condition order matters.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Structure modular code with functions, sensor noise filtering, boundary-case validation, and hysteresis to prevent erratic switching.',
        explanation:
          'Engineering-grade software separates hardware reading, data filtering, and decision logic into reusable, testable functions. Physical sensors like an ultrasonic HC-SR04 suffer from echo dropouts and jitter around threshold boundaries. Innovators handle edge cases explicitly: discarding out-of-range readings, taking a 5-sample median filter, and adding hysteresis (e.g., turning a pump ON below 20% and OFF above 85%) so relays do not chatter rapidly near a single threshold.',
        keyConceptTakeaway:
          'Modular decomposition, median filtering, and hysteresis make sensor-driven programs reliable in messy real-world environments.',
        keyTerms: [
          {term: 'Modularity / Function', meaning: 'Packaging a focused task into a reusable named block with clear inputs and outputs.'},
          {term: 'Hysteresis', meaning: 'Using separate turn-on and turn-off thresholds to prevent rapid flickering around a boundary.'},
          {term: 'Edge Case', meaning: 'An unusual input (like zero, timeout, or noisy spike) that can break untested code.'},
        ],
        practicalActivity: {
          title: 'Ultrasonic Logger Calibration & Filter Design',
          duration: '60 mins',
          summary:
            'Follow the Microcontroller Ultrasonic Distance Logger guide, adding a 5-reading median filter and testing how angled surfaces or soft fabric affect echo reliability.',
        },
        knowledgeCheck: {
          prompt:
            'Why is a 5-sample median filter often better than a simple average when reading an ultrasonic distance sensor?',
          answerExplanation:
            'An occasional missed echo can return a huge bogus spike (e.g., 400 cm); a median ignores the single spike completely whereas a mean is pulled wildly off target.',
        },
      },
    },
    relatedProjectSlugs: ['microcontroller-ultrasonic-distance-logger'],
    relatedResourceSlugs: [
      'how-sensors-turn-the-physical-world-into-digital-decisions',
    ],
    interactiveActivitySlots: [
      {
        id: 'slot-tech-sensor-logic-sandbox',
        title: 'Sensor Threshold & Logic Flow Exercise',
        activityType: 'computing-exercise',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Test step sequences, if/else thresholds, and noisy sensor spikes in a safe visual logic sandbox.',
        interactiveVariables: ['Sensor Input Value', 'Threshold Cutoff', 'Median Filter On/Off'],
      },
    ],
  },

  {
    topicId: 'computer-systems',
    disciplineSlug: 'technology',
    title: 'Computer Systems, Binary Signals & Digital Logic Gates',
    description:
      'How computers turn simple ON/OFF electrical switches (1s and 0s) into logic gates, truth tables, combinational circuits, and binary arithmetic.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Electricity & Switches',
        disciplineSlug: 'physics',
        topicId: 'electricity',
        note: 'Digital logic gates are built from fast electronic switches representing 0 (OFF) and 1 (ON).',
      },
    ],
    coreConcepts: [
      'Binary signals use two clean states: 0 (OFF / LOW) and 1 (ON / HIGH)',
      'Logic gates (AND, OR, NOT, NAND, NOR, XOR, XNOR) combine inputs using exact rules',
      'Truth tables record every possible input combination and its deterministic output',
      'Multi-gate combinational circuits chain gate outputs into downstream gates to solve real tasks',
      'Half Adders and Full Adders use XOR and AND/OR gates to perform binary addition inside CPUs',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'physics',
        connection: 'Transistors act as microscopic voltage-controlled switches that physically implement 0 and 1 states.',
      },
      {
        disciplineSlug: 'mathematics',
        connection: 'Boolean algebra, De Morgan’s laws, and base-2 binary place values govern digital circuit equivalence and simplification.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Predict how everyday ON (1) and OFF (0) switches control output lights through AND, OR, and NOT gates.',
        explanation:
          'Inside every phone, tablet, and robot are millions of tiny switches that can only be ON (1) or OFF (0). Groups of switches form simple decision makers called logic gates. An AND gate turns a light ON only when both switches are ON, like a vault needing two keys. An OR gate turns the light ON if either switch is ON, like two hallway light buttons. A NOT gate flips the signal to its opposite, turning a night-light ON when sunlight turns OFF.',
        keyConceptTakeaway:
          'Computers make smart decisions by combining simple 1 (ON) and 0 (OFF) switches with AND, OR, and NOT rules.',
        keyTerms: [
          {term: 'Binary Signal (1 / 0)', meaning: 'A simple message that can only be ON (1) or OFF (0).'},
          {term: 'Logic Gate', meaning: 'A tiny decision block that checks input switches and decides whether the output turns ON or OFF.'},
          {term: 'Inverter (NOT Gate)', meaning: 'A gate that flips a signal to its opposite: ON becomes OFF, and OFF becomes ON.'},
        ],
        practicalActivity: {
          title: 'Two-Key Vault & Night-Light Switch Test',
          duration: '15 mins',
          summary:
            'Open the Logic Gates & Digital Circuits Explorer below on Explorer level, test every switch pair on AND, OR, and NOT gates, and predict whether the light turns ON before flipping the switch.',
        },
        knowledgeCheck: {
          prompt:
            'If a two-key vault uses an AND gate and Key A is ON (1) while Key B is OFF (0), will the vault light turn ON?',
          answerExplanation:
            'No — an AND gate turns ON (1) only when both Key A AND Key B are ON at the same time.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Construct and read truth tables for AND, OR, NOT, NAND, NOR, and XOR gates, and trace signals through multi-gate circuits.',
        explanation:
          'A truth table lists every possible combination of 0 and 1 inputs so you can verify a gate or circuit with complete certainty. Beyond AND, OR, and NOT, engineers use NAND (NOT-AND), NOR (NOT-OR), and XOR (Exclusive OR, which outputs 1 only when inputs differ). Connecting one gate’s output wire into the next gate’s input builds multi-gate decision systems — like a room alarm that triggers when a window OR door opens AND the disable switch is NOT active.',
        keyConceptTakeaway:
          'Truth tables map every input combination to an exact output, and chaining gates together creates multi-step digital decisions.',
        keyTerms: [
          {term: 'Truth Table', meaning: 'A complete table showing the output bit for every possible combination of binary input switches.'},
          {term: 'XOR Gate', meaning: 'Exclusive OR — outputs 1 when the two inputs are different (0,1 or 1,0) and 0 when they match.'},
          {term: 'Signal Propagation', meaning: 'Tracing 0 and 1 outputs from stage-1 gates along wires into stage-2 and stage-3 gates.'},
        ],
        practicalActivity: {
          title: 'Smart Room Alarm Multi-Gate Truth Table Audit',
          duration: '25 mins',
          summary:
            'Switch the Logic Gates & Digital Circuits Explorer to Discoverer level, load the Smart Room Alarm circuit, and click through all 8 rows of its truth table to see how the NOT gate overrides the OR gate.',
        },
        knowledgeCheck: {
          prompt:
            'How does connecting an AND gate directly into a NOT gate compare to a single NAND gate?',
          answerExplanation:
            'They have identical truth tables: both output 0 only when both inputs are 1, and output 1 for all other combinations.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Apply Boolean algebra, De Morgan’s laws, universal NAND/NOR constructions, circuit simplification, and Half/Full Adder binary arithmetic.',
        explanation:
          'Combinational digital hardware is governed by Boolean algebra. Because NAND and NOR are functionally complete (universal), any logic gate or processor block can be fabricated purely from NAND cells — for example, ¬(¬A · ¬B) = A + B via De Morgan’s theorem. Combining XOR (for the Sum bit, 2⁰) with AND/OR (for the Carry bit, 2¹) turns pure logic gates into Half Adders and Full Adders that execute binary addition (A + B + Cin = {Cout, Sum}) at the heart of every CPU arithmetic logic unit.',
        keyConceptTakeaway:
          'Boolean identities simplify gate count, universal NAND/NOR gates can build any logic function, and XOR + AND/OR networks perform binary arithmetic.',
        keyTerms: [
          {term: 'Universal Gate (NAND / NOR)', meaning: 'A functionally complete gate that alone can construct NOT, AND, OR, and any combinational circuit.'},
          {term: 'De Morgan’s Laws', meaning: 'Boolean dualities stating ¬(A · B) = ¬A + ¬B and ¬(A + B) = ¬A · ¬B.'},
          {term: 'Half / Full Adder', meaning: 'Combinational arithmetic circuits using XOR and AND/OR gates to add binary bits and propagate a Carry bit.'},
        ],
        practicalActivity: {
          title: 'Full Adder Signal Trace & Boolean Simplification Lab',
          duration: '35 mins',
          summary:
            'In the Logic Gates & Digital Circuits Explorer (Innovator level), step gate-by-gate through 1 + 1 + 1 = 11₂ on the Full Adder, verify the 3-NAND universal OR circuit, and prove why (A·B)+(A·¬B) reduces to A.',
        },
        knowledgeCheck: {
          prompt:
            'In a Full Adder with A = 1, B = 1, and Cin = 1, what are the binary values of Carry Out (Cout) and Sum?',
          answerExplanation:
            '1 + 1 + 1 = 3 in decimal, which is 11₂ in binary: Cout (2¹) = 1 and Sum (2⁰) = 1.',
        },
      },
    },
    relatedProjectSlugs: ['microcontroller-ultrasonic-distance-logger'],
    relatedResourceSlugs: [
      'how-sensors-turn-the-physical-world-into-digital-decisions',
    ],
    interactiveActivitySlots: [
      {
        id: 'slot-tech-digital-logic-explorer',
        title: 'Logic Gates & Digital Circuits Explorer',
        activityType: 'computing-exercise',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'available',
        existingHref: '/learn/technology#digital-logic-lab',
        summary:
          'Flip binary switches (0 and 1), trace signals through AND/OR/NOT/NAND/NOR/XOR/XNOR gates, inspect live truth tables, verify De Morgan universal NAND circuits, and run Half and Full Adders.',
        interactiveVariables: [
          'Input Switches (0 / 1)',
          'Gate & Circuit Architecture',
          'Step-by-Step Signal Trace',
          'Truth Table & Binary Addition',
        ],
      },
    ],
  },

  {
    topicId: 'algorithms',
    disciplineSlug: 'technology',
    title: 'Algorithms, Searching & Problem Efficiency',
    description:
      'How smart step-by-step strategies dramatically reduce the work needed to search, sort, and solve large real-world problems.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Programming Sequences',
        disciplineSlug: 'technology',
        topicId: 'programming',
        note: 'Writing clear step-by-step procedures prepares learners to compare faster vs. slower strategies.',
      },
    ],
    coreConcepts: [
      'Multiple valid strategies can solve the same problem',
      'Organizing data first speeds up searching later',
      'Linear scan vs. divide-and-conquer binary search',
      'Growth rates and algorithmic time complexity (O(n) vs. O(log n))',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'mathematics',
        connection: 'Repeated halving connects directly to powers of 2 and logarithms.',
      },
      {
        disciplineSlug: 'engineering',
        connection: 'Fast algorithms let low-power microcontrollers and navigation systems respond in milliseconds.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Discover that guessing the middle of an ordered list finds a hidden number much faster than checking one by one.',
        explanation:
          'Imagine looking for the word "Tiger" in a dictionary. You do not start on page 1 and read every word—that would take forever! Instead, you flip near the middle, see if "Tiger" comes before or after, and skip half the book in one move. A clever step-by-step plan like that is called an algorithm.',
        keyConceptTakeaway:
          'An algorithm is a smart step-by-step plan, and splitting an ordered list in half saves huge amounts of time.',
        keyTerms: [
          {term: 'Algorithm', meaning: 'A step-by-step plan for solving a puzzle or completing a task.'},
          {term: 'Sorted Order', meaning: 'Arranging items neatly (like A–Z or smallest to largest) so they are easy to find.'},
        ],
        practicalActivity: {
          title: '1-to-32 Number Guessing Game',
          duration: '15 mins',
          summary:
            'Have a partner pick a secret number from 1 to 32; compare counting up from 1 against always guessing the exact middle using "higher/lower" clues—you can always win in at most 5 guesses!',
        },
        knowledgeCheck: {
          prompt:
            'Why does the "guess the middle" trick only work if the numbers or words are already in order?',
          answerExplanation:
            'If items are jumbled randomly, knowing the middle item does not tell you which half holds your target.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Compare linear search and binary search by counting worst-case steps as list size doubles.',
        explanation:
          'Checking every item in order (linear search) works on any list, but doubling the list doubles the worst-case work. On a sorted list, binary search inspects the midpoint and eliminates half the remaining items every single step. Doubling a sorted list from 1,000 items to 2,000 items adds only ONE extra step! That is why sorted indexes power library catalogs, contact lists, and search engines.',
        keyConceptTakeaway:
          'Linear search grows directly with list size, while binary search adds just one step each time a sorted list doubles.',
        keyTerms: [
          {term: 'Linear Search', meaning: 'Checking items one by one from start to finish.'},
          {term: 'Binary Search', meaning: 'Repeatedly checking the middle of a sorted list and discarding the impossible half.'},
          {term: 'Worst-Case Steps', meaning: 'The maximum number of checks an algorithm could ever need for a given input size.'},
        ],
        practicalActivity: {
          title: 'Card-Deck Search Step Counter',
          duration: '25 mins',
          summary:
            'Place 16 numbered cards face down in sorted order, count steps needed to find target cards via linear vs. binary search, then repeat with 32 cards and chart the difference.',
        },
        knowledgeCheck: {
          prompt:
            'If binary search takes at most 10 steps to search 1,024 sorted records, how many worst-case steps does it need for 2,048 sorted records?',
          answerExplanation:
            'Just 11 steps—one single comparison cuts 2,048 down to 1,024.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Analyze algorithmic scaling with Big-O notation (O(1), O(log n), O(n), O(n²)) and evaluate sorting vs. searching trade-offs.',
        explanation:
          'Hardware speedups help by a constant factor, but algorithmic complexity decides whether a problem is solvable at scale. For n = 1,000,000 items, an O(n) linear scan takes up to 1,000,000 comparisons, while O(log₂ n) binary search needs at most ⌈log₂(1,000,000)⌉ = 20 comparisons. Engineers also weigh preprocessing costs: sorting once costs O(n log n), which pays off enormously when performing thousands of subsequent O(log n) lookups, whereas a single unsorted lookup is cheaper in O(n).',
        keyConceptTakeaway:
          'Big-O growth analysis reveals why O(log n) and O(n log n) algorithms scale to millions of records while O(n²) algorithms stall.',
        keyTerms: [
          {term: 'Time Complexity (Big-O)', meaning: 'Mathematical description of how an algorithm’s step count grows as input size n increases.'},
          {term: 'Divide and Conquer', meaning: 'Strategy that splits a problem into smaller independent sub-problems (e.g., binary search, merge sort).'},
          {term: 'Trade-Off Analysis', meaning: 'Balancing setup cost (sorting/memory) against query speed for a specific workload.'},
        ],
        practicalActivity: {
          title: 'Scaling Table: n vs. log₂(n) vs. n² Benchmark',
          duration: '35 mins',
          summary:
            'Compute step counts for n = 10, 100, 1,000, and 1,000,000 across O(log n), O(n), O(n log n), and O(n²), estimating runtimes at 1 million steps/second.',
        },
        knowledgeCheck: {
          prompt:
            'If you only ever need to search a freshly collected unsorted list of 10,000 sensor readings ONCE, should you sort it first to run binary search or run a single linear scan?',
          answerExplanation:
            'Run a single linear scan (O(n)): sorting first takes O(n log n) work, which is more work than scanning the list once. Sorting pays off only when you search repeatedly.',
        },
      },
    },
    relatedProjectSlugs: ['microcontroller-ultrasonic-distance-logger'],
    relatedResourceSlugs: [
      'how-sensors-turn-the-physical-world-into-digital-decisions',
      'four-questions-that-replace-rote-memorization',
    ],
    interactiveActivitySlots: [
      {
        id: 'slot-tech-search-sort-race',
        title: 'Linear vs. Binary Search Step Visualizer',
        activityType: 'computing-exercise',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Step side-by-side through linear and binary search across growing datasets while comparing live step counters.',
        interactiveVariables: ['Dataset Size (16 – 1,000,000)', 'Target Value', 'Sorted vs. Unsorted'],
      },
    ],
  },

  // ===========================================================================
  // 6. ENGINEERING & INNOVATION — Representative Topics (Mechanical & Civil)
  // ===========================================================================
  {
    topicId: 'mechanical-systems',
    disciplineSlug: 'engineering',
    title: 'Mechanical Systems, Levers & Hydraulics',
    description:
      'How levers, gears, and fluid-filled hydraulic pistons trade distance for force to lift heavy loads safely and smoothly.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'explorer',
    prerequisites: [
      {
        label: 'Force & Motion',
        disciplineSlug: 'physics',
        topicId: 'force',
        note: 'Understanding pushes, pulls, and friction explains how machines multiply force.',
      },
    ],
    coreConcepts: [
      'Simple machines make lifting easier by trading distance for force',
      'Incompressible water transmits pressure evenly through tubes',
      'Pascal’s Principle and hydraulic area ratios',
      'Work conservation (F₁·d₁ = F₂·d₂) and real frictional efficiency',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'physics',
        connection: 'Pressure (P = F/A) and conservation of mechanical work govern every lever, pulley, and hydraulic lift.',
      },
      {
        disciplineSlug: 'mathematics',
        connection: 'Area scales with diameter squared ((D₂/D₁)²), creating dramatic force multiplication from modest size changes.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Discover how a longer lever handle or water-filled syringes let a small push lift a heavier load over a shorter distance.',
        explanation:
          'Have you ever tried opening a heavy door by pushing right next to the hinges? It feels super hard! Push near the outer handle instead, and the door swings easily. Machines like seesaws, bottle openers, and water-filled syringe lifts all share one secret: you can lift something heavy with a gentle push as long as your hand moves a little farther.',
        keyConceptTakeaway:
          'Machines multiply your push by trading a longer gentle push for a shorter, stronger lift.',
        keyTerms: [
          {term: 'Lever', meaning: 'A rigid bar resting on a turning point (fulcrum) that makes lifting easier.'},
          {term: 'Hydraulic Lift', meaning: 'A machine that pushes liquid through tubes to lift heavy loads smoothly.'},
        ],
        practicalActivity: {
          title: 'Ruler Lever & Dual-Syringe Push Test',
          duration: '30 mins',
          summary:
            'Balance a ruler over a pencil fulcrum to lift a small book with one finger, then connect two water-filled plastic syringes via tubing to feel force transfer through liquid.',
        },
        knowledgeCheck: {
          prompt:
            'Why does squeezing a water-filled syringe move the second syringe right away, whereas an air-filled syringe feels spongy and barely moves the load?',
          answerExplanation:
            'Air squishes easily into a smaller space, while water barely compresses at all and pushes the second plunger immediately.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Apply Pascal’s Principle (P = F/A) to explain why connecting a narrow syringe to a wider syringe multiplies output force.',
        explanation:
          'In an enclosed water-filled tube, pressure spreads equally in every direction—that is Pascal’s Principle (P = F₁/A₁ = F₂/A₂). Pushing gently on a narrow syringe creates high pressure across its small area. That exact same pressure acts on every square centimeter of a wider output syringe, multiplying total lifting force! Because liquid volume stays constant, the small plunger must travel farther while the wide plunger rises slowly with greater force.',
        keyConceptTakeaway:
          'Uniform fluid pressure multiplies force in proportion to piston area (F₂/F₁ = A₂/A₁) while reducing output stroke distance.',
        keyTerms: [
          {term: 'Pressure (P)', meaning: 'Force spread over an area, P = F / A.'},
          {term: 'Pascal’s Principle', meaning: 'Pressure applied to a confined incompressible fluid transmits undiminished throughout the fluid.'},
          {term: 'Mechanical Advantage', meaning: 'Factor by which a machine multiplies your input force.'},
        ],
        practicalActivity: {
          title: 'Build a Basic Dual-Syringe Hydraulic Lift',
          duration: '45 mins',
          summary:
            'Connect a 5 mL input syringe to a 20 mL output syringe filled with water (following our Hydraulic System guide) and measure both plunger travel distances and lifted weight.',
        },
        knowledgeCheck: {
          prompt:
            'If your wide output piston has 4 times the cross-sectional area of your narrow input piston, how far does the wide piston rise when you push the narrow piston down 8 cm?',
          answerExplanation:
            'It rises 2 cm (8 cm ÷ 4), because the exact same volume of water displaced by the narrow cylinder spreads across 4 times the area.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Calculate ideal vs. actual mechanical advantage using diameter ratios (D₂/D₁)² and quantify energy losses from seal friction.',
        explanation:
          'Because circular piston area scales with the square of diameter (A = π·D²/4), doubling cylinder diameter quadruples ideal mechanical advantage (IMA = (D₂/D₁)²). By conservation of energy, ideal work in equals ideal work out (F₁·d₁ = F₂·d₂)—machines never create free energy. In real hydraulic excavators and braking systems, rubber O-ring friction, fluid viscosity, and trapped air bubbles reduce Actual Mechanical Advantage (AMA = F_out / F_in) below IMA, yielding measurable mechanical efficiency η = (AMA / IMA) × 100%.',
        keyConceptTakeaway:
          'Ideal advantage scales as (D₂/D₁)², work remains conserved, and real efficiency η = AMA / IMA reveals friction and air-bubble losses.',
        keyTerms: [
          {term: 'Ideal vs. Actual Mechanical Advantage', meaning: 'Theoretical force ratio from geometry (IMA = A₂/A₁) vs. real measured ratio (AMA = F_out/F_in).'},
          {term: 'Mechanical Efficiency (η)', meaning: 'Percentage of input work delivered to useful output, (W_out / W_in) × 100%.'},
          {term: 'Work Conservation', meaning: 'Ideal energy balance F₁·d₁ = F₂·d₂ proving force gain always trades off distance.'},
        ],
        practicalActivity: {
          title: 'Hydraulic Efficiency & Friction Loss Audit',
          duration: '60 mins',
          summary:
            'Measure piston diameters with a ruler/caliper to calculate IMA, weigh minimum force needed to lift a known mass to compute AMA, and determine system efficiency η.',
        },
        knowledgeCheck: {
          prompt:
            'A hydraulic lift has IMA = 4.0, yet lifting a 16 N load requires 5.0 N on the input piston instead of 4.0 N. What is its AMA and mechanical efficiency, and where did the extra energy go?',
          answerExplanation:
            'AMA = 16 / 5 = 3.2, so efficiency η = (3.2 / 4.0) × 100% = 80%. The remaining 20% overcame rubber seal friction and viscous fluid drag as trace heat.',
        },
      },
    },
    relatedProjectSlugs: ['make-a-basic-hydraulic-system'],
    relatedResourceSlugs: ['how-to-design-a-fair-scientific-experiment'],
    interactiveActivitySlots: [
      {
        id: 'slot-eng-hydraulic-press',
        title: 'Pascal Hydraulic Force & Efficiency Simulator',
        activityType: 'engineering-challenge',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Resize input and output pistons, toggle trapped air bubbles or seal friction, and test lifting loads while tracking pressure and work.',
        interactiveVariables: ['Piston Diameter Ratio', 'Input Force (N)', 'Seal Friction / Air Bubble'],
      },
    ],
  },

  {
    topicId: 'civil-engineering',
    disciplineSlug: 'engineering',
    title: 'Civil Engineering, Bridges & Load Paths',
    description:
      'How bridges carry heavy vehicles across rivers by channeling weight through tension, compression, and rigid triangular geometry.',
    applicableAgeGroups: ['explorer', 'discoverer', 'innovator'],
    primaryAgeGroup: 'discoverer',
    prerequisites: [
      {
        label: 'Geometry & Triangle Rigidity',
        disciplineSlug: 'mathematics',
        topicId: 'geometry',
        note: 'Knowing why triangles resist shearing directly explains truss bridge layouts.',
      },
      {
        label: 'Force & Balance',
        disciplineSlug: 'physics',
        topicId: 'force',
        note: 'Bridges stand safely when upward support reactions balance downward loads.',
      },
    ],
    coreConcepts: [
      'Beam bending vs. folded/triangulated stiffness',
      'Tension (pulling) vs. compression (squeezing) inside beams',
      'Truss load paths from deck to bridge supports',
      'Strength-to-weight efficiency and buckling failure modes',
    ],
    crossDisciplineConnections: [
      {
        disciplineSlug: 'mathematics',
        connection: '60° equilateral triangle geometry and trigonometry compute exact axial bar forces.',
      },
      {
        disciplineSlug: 'physics',
        connection: 'Static equilibrium (ΣF = 0, Στ = 0) ensures bridge supports carry all dead and live loads safely.',
      },
    ],
    tiers: {
      explorer: {
        ageGroup: 'explorer',
        learningObjective:
          'Test how folding flat paper or adding triangular sides lets a light bridge carry many times its own weight.',
        explanation:
          'Lay one flat sheet of paper between two stacks of books and place a coin in the middle—it bends right down! Now fold that exact same sheet back and forth like a paper fan (accordion pleats) and set it back across the gap. Suddenly it can hold a stack of coins! Engineers shape steel and concrete into triangles and deep beams so every piece helps share the weight down to the ground supports.',
        keyConceptTakeaway:
          'How you shape a material—like folding pleats or building triangles—makes a bridge vastly stronger without adding extra weight.',
        keyTerms: [
          {term: 'Span', meaning: 'The open distance a bridge crosses between its supports.'},
          {term: 'Load', meaning: 'The weight pushing down on a structure (its own weight plus traffic).'},
        ],
        practicalActivity: {
          title: 'Flat vs. Folded Paper Bridge Challenge',
          duration: '20 mins',
          summary:
            'Span a 15 cm gap between two books with one flat sheet vs. an accordion-folded sheet of paper and count how many coins each holds before sagging.',
        },
        knowledgeCheck: {
          prompt:
            'Why did the folded paper hold far more coins than the flat sheet even though both used the exact same piece of paper?',
          answerExplanation:
            'Folding creates vertical walls that resist bending much better than a thin flat sheet.',
        },
      },
      discoverer: {
        ageGroup: 'discoverer',
        learningObjective:
          'Identify which parts of a loaded bridge experience compression (squeezing) and which experience tension (pulling), and measure deflection.',
        explanation:
          'When heavy weight sits on the middle of a bridge, the top edge gets squeezed together (compression) while the bottom edge gets stretched apart (tension). A truss bridge arranges lightweight bars into triangles so every bar either pulls cleanly in tension or pushes cleanly in compression instead of bending weakly. Testing a scale craft-stick bridge by adding coins step by step and measuring mid-span sag (deflection) shows how stiffness grows with good triangulation.',
        keyConceptTakeaway:
          'Loaded bridges experience compression on top and tension below; triangular trusses channel forces cleanly along straight members.',
        keyTerms: [
          {term: 'Compression', meaning: 'A pushing or squeezing force trying to shorten a structural member.'},
          {term: 'Tension', meaning: 'A pulling or stretching force trying to lengthen a structural member.'},
          {term: 'Deflection', meaning: 'How far the center of a beam or bridge bends downward under a load.'},
        ],
        practicalActivity: {
          title: 'Warren Truss Load & Deflection Test',
          duration: '55 mins',
          summary:
            'Assemble a craft-stick Warren truss bridge (using our Structural Truss Bridge guide) and log mid-span deflection in millimeters as weights increase.',
        },
        knowledgeCheck: {
          prompt:
            'When a bridge bends slightly downward in the middle under a truck, is the bottom deck cord under tension or compression?',
          answerExplanation:
            'The bottom cord is being stretched longer, so it is under tension, while the top chord is squeezed in compression.',
        },
      },
      innovator: {
        ageGroup: 'innovator',
        learningObjective:
          'Calculate truss efficiency ratio (failure load / bridge mass), resolve axial member forces via equilibrium, and diagnose buckling vs. joint failure.',
        explanation:
          'Real civil engineers optimize structural efficiency (Failure Load ÷ Dead Weight) while applying safety factors for live traffic, wind, and river-pier scour. Using method-of-joints equilibrium (ΣF_x = 0, ΣF_y = 0), vertical support reaction R at an abutment enters a 60° diagonal member as axial compression F = R / sin(60°). Notice that slender compression members fail earlier by sideways buckling than tension members of equal size—meaning reinforcing top chords and diagonal joints yields the largest gain in strength-to-weight ratio.',
        keyConceptTakeaway:
          'Method-of-joints equilibrium, buckling analysis, and strength-to-weight efficiency guide safe, economical bridge design.',
        keyTerms: [
          {term: 'Buckling', meaning: 'Sudden sideways bending of a slender member under compression before the material crushes.'},
          {term: 'Strength-to-Weight Ratio', meaning: 'Maximum load carried divided by the bridge’s own mass—a core metric of structural efficiency.'},
          {term: 'Static Equilibrium', meaning: 'Condition where all horizontal forces, vertical forces, and turning moments sum to zero.'},
        ],
        practicalActivity: {
          title: 'Bridge Redesign for Maximum Strength-to-Weight Ratio',
          duration: '75 mins',
          summary:
            'Weigh your test truss, load it to controlled failure, record which member/joint failed first, and iterate the bracing to raise Failure Load / Bridge Mass.',
        },
        knowledgeCheck: {
          prompt:
            'If Bridge A weighs 40 g and holds 2,000 g, while Bridge B weighs 100 g and holds 3,500 g, which design has higher structural efficiency?',
          answerExplanation:
            'Bridge A has an efficiency ratio of 2000/40 = 50× its own weight, outperforming Bridge B’s 3500/100 = 35× ratio.',
        },
      },
    },
    relatedProjectSlugs: ['load-test-a-structural-truss-bridge'],
    relatedResourceSlugs: ['how-to-design-a-fair-scientific-experiment'],
    interactiveActivitySlots: [
      {
        id: 'slot-eng-truss-load-lab',
        title: 'Bridge & Truss Design Explorer',
        activityType: 'engineering-challenge',
        targetAgeGroups: ['explorer', 'discoverer', 'innovator'],
        status: 'available',
        existingHref: '/learn/engineering#bridge-truss-lab',
        summary:
          'Compare determinate 2D bridge trusses (King-Post, Shallow/Deep Warren, Pratt, Howe) plus unstable and indeterminate diagnostic structures, inspecting live tension, compression, support reactions, axial stress, safety factors, mass, and cost.',
        interactiveVariables: [
          'Truss Geometry (King-Post / Warren / Pratt / Howe)',
          'Material & Cross-Section Area (cm²)',
          'Vertical & Horizontal Nodal Loads (kN)',
          'Deck Load Placement',
        ],
      },
      {
        id: 'slot-eng-fair-experiment-checklist',
        title: 'Controlled Variable & Measurement Lab',
        activityType: 'scientific-experiment',
        targetAgeGroups: ['discoverer', 'innovator'],
        status: 'planned',
        summary:
          'Interactive variable-isolation workshop pairing theoretical expectations against empirical trial logs.',
        interactiveVariables: ['Independent Variable', 'Controlled Constants', 'Trial Repeats'],
      },
    ],
  },
] as const;

const SCAFFOLD_MAP: Record<string, CurriculumTopicScaffold> =
  CURRICULUM_TOPIC_SCAFFOLDS.reduce(
    (acc, scaffold) => {
      acc[makeTopicKey(scaffold.disciplineSlug, scaffold.topicId)] = scaffold;
      return acc;
    },
    {} as Record<string, CurriculumTopicScaffold>
  );

export function getTopicAgeProfile(
  disciplineSlug: DisciplineSlug,
  topicId: string
): TopicAgeProfile | undefined {
  return TOPIC_AGE_PROFILE_MAP[makeTopicKey(disciplineSlug, topicId)];
}

export function getCurriculumScaffold(
  disciplineSlug: DisciplineSlug,
  topicId: string
): CurriculumTopicScaffold | undefined {
  return SCAFFOLD_MAP[makeTopicKey(disciplineSlug, topicId)];
}

export function getScaffoldsByDiscipline(
  disciplineSlug: DisciplineSlug
): readonly CurriculumTopicScaffold[] {
  return CURRICULUM_TOPIC_SCAFFOLDS.filter(
    (scaffold) => scaffold.disciplineSlug === disciplineSlug
  );
}

export function getScaffoldsForProjectSlug(
  projectSlug: string
): readonly CurriculumTopicScaffold[] {
  return CURRICULUM_TOPIC_SCAFFOLDS.filter((scaffold) =>
    scaffold.relatedProjectSlugs.includes(projectSlug)
  );
}

export function getScaffoldsForResourceSlug(
  resourceSlug: string
): readonly CurriculumTopicScaffold[] {
  return CURRICULUM_TOPIC_SCAFFOLDS.filter((scaffold) =>
    scaffold.relatedResourceSlugs.includes(resourceSlug)
  );
}

const INTERACTIVE_ACTIVITY_KIND_LABELS: Record<InteractiveActivityKind, string> =
  {
    'interactive-visualization': 'Interactive Visualization',
    'virtual-laboratory': 'Virtual Laboratory',
    'scientific-experiment': 'Scientific Experiment',
    'physics-simulation': 'Physics Simulation',
    'mathematical-exploration': 'Mathematical Exploration',
    'chemistry-demonstration': 'Chemistry Demonstration',
    'biological-model': 'Biological Model',
    'computing-exercise': 'Computing Exercise',
    'engineering-challenge': 'Engineering Challenge',
  };

export function formatInteractiveActivityKind(
  kind: InteractiveActivityKind
): string {
  return INTERACTIVE_ACTIVITY_KIND_LABELS[kind];
}
