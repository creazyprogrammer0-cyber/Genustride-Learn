/**
 * Genustride Learn — Bridge & Truss Design Explorer Age-Tiered Educational Content
 *
 * Supplies learning objectives, pre-experiment predictions, guided engineering
 * challenges, unscored self-check questions, and contextual live structural
 * explanations for:
 *   - Explorer (8–10): Bridge purpose, supports, triangle rigidity, comparing simple designs
 *   - Discoverer (11–13): Tension vs. compression, truss configurations, load paths,
 *     support reactions, and material efficiency
 *   - Innovator (14–16): Static equilibrium (ΣFx, ΣFy, ΣM), force resolution,
 *     joint equilibrium, determinate vs. indeterminate trusses, axial stress (σ = F/A),
 *     safety factors, and engineering trade-off optimization
 */

import type {AgeGroupId} from '@/lib/learning-taxonomy';
import type {
  SimulationKnowledgeCheck,
  SimulationPredictionOption,
} from '@/components/simulations/simulation-primitives';
import type {
  LoadDistributionMode,
  MemberForceResult,
  StructuralMaterialId,
  TrussAnalysisResult,
  TrussPresetDefinition,
} from '@/lib/simulations/bridge-truss-engineering';

export const BRIDGE_TRUSS_TIER_DESCRIPTIONS: Record<AgeGroupId, string> = {
  explorer: 'Supports, triangle shapes & comparing bridge strength',
  discoverer: 'Tension, compression, load paths & reactions',
  innovator: 'Static equilibrium, σ = F/A, Euler buckling & trade-offs',
};

export interface BridgeEngineeringChallenge {
  readonly id: string;
  readonly title: string;
  readonly goalText: string;
  readonly reasoningNote: string;
  readonly hint: string;
  readonly checkComplete: (context: {
    readonly preset: TrussPresetDefinition;
    readonly result: TrussAnalysisResult;
    readonly verticalLoadDownKN: number;
    readonly horizontalLoadRightKN: number;
  }) => boolean;
  readonly successMessage: string;
}

export interface BridgeTierGuide {
  readonly tier: AgeGroupId;
  readonly defaultPresetId: string;
  readonly defaultMaterialId: StructuralMaterialId;
  readonly defaultAreaCm2: number;
  readonly defaultVerticalLoadKN: number;
  readonly defaultHorizontalLoadKN: number;
  readonly defaultDistribution: LoadDistributionMode;
  readonly introduction: string;
  readonly learningObjectives: readonly string[];
  readonly prePrediction: {
    readonly prompt: string;
    readonly subtitle: string;
    readonly options: readonly SimulationPredictionOption[];
  };
  readonly challenge: BridgeEngineeringChallenge;
  readonly underlyingPrincipleTitle: string;
  readonly underlyingPrincipleSummary: string;
  readonly keyEquations?: readonly {
    readonly formula: string;
    readonly explanation: string;
  }[];
  readonly knowledgeChecks: readonly SimulationKnowledgeCheck[];
}

export const BRIDGE_TRUSS_TIER_GUIDES: Readonly<
  Record<AgeGroupId, BridgeTierGuide>
> = {
  explorer: {
    tier: 'explorer',
    defaultPresetId: 'king-post',
    defaultMaterialId: 'timber',
    defaultAreaCm2: 20,
    defaultVerticalLoadKN: 20,
    defaultHorizontalLoadKN: 0,
    defaultDistribution: 'single-node',
    introduction:
      'A bridge carries weight safely across an open gap to the ground supports on each side. Try different bridge shapes, add truck weight, and see why triangles stay sturdy while plain squares fold sideways.',
    learningObjectives: [
      'Explain how a bridge passes weight down to the ground supports at both ends.',
      'Observe why triangular shapes stay rigid while unbraced rectangles become unstable.',
      'Compare how bridge height, shape, and material change how much weight a bridge safely holds.',
    ],
    prePrediction: {
      prompt:
        'Suppose you build two bridges of the exact same length out of wooden bars: one made only of squares (no diagonals) and one braced with triangles. What happens when a heavy truck drives onto the middle?',
      subtitle: 'Choose your prediction, then test both designs on the workbench',
      options: [
        {
          id: 'exp-pred-triangles',
          label:
            'The square frame folds sideways and is unstable, while the triangular bridge locks its shape and carries the weight to the supports.',
          isScientificallyAccurate: true,
          feedback:
            'Spot on! You cannot tilt a triangle without stretching or crushing one of its sides, so triangles lock a bridge into a rigid shape.',
        },
        {
          id: 'exp-pred-squares-stronger',
          label:
            'The square frame holds more weight because straight vertical posts are stronger than slanted bars.',
          isScientificallyAccurate: false,
          feedback:
            'Try selecting "Square Frame (No Triangles)" below! Because the corners act like hinges, rectangles can lean and fold unless diagonal bars split them into triangles.',
        },
        {
          id: 'exp-pred-same',
          label:
            'Both bridges hold the exact same weight as long as they are made from the same wood.',
          isScientificallyAccurate: false,
          feedback:
            'Material matters, but shape matters first! Test both designs below to see why engineers depend on triangular geometry.',
        },
      ],
    },
    challenge: {
      id: 'exp-tall-timber-bridge',
      title: 'Explorer Challenge: Make a Safe Timber Bridge for a 25 kN Truck',
      goalText:
        'Keep the material set to Timber and increase the bridge load to at least 25 kN. Find the bridge shape that stays in the Safe zone (safety margin ≥ 2.0) without switching to heavy metal.',
      reasoningNote:
        'Good engineering starts with smart geometry before spending more money on heavier materials.',
      hint: 'Compare the Simple Triangle Bridge, Low Triangle Truss, and Tall Triangle Truss at 25 kN in Timber.',
      checkComplete: ({result, verticalLoadDownKN}) =>
        result.valid &&
        result.material.id === 'timber' &&
        verticalLoadDownKN >= 25 &&
        result.metrics !== null &&
        result.metrics.safetyRating === 'safe',
      successMessage:
        'Well engineered! The Tall Triangle Truss spreads the 25 kN truck load through taller triangles, keeping every wooden bar safely within its limit.',
    },
    underlyingPrincipleTitle: 'Why Engineers Build Bridges With Triangles',
    underlyingPrincipleSummary:
      'Every bridge must carry downward weight to the solid supports at each end. A pin-jointed rectangle can lean into a parallelogram with very little push, so it is unstable. Adding diagonal bars turns rectangles into locked triangles, and making those triangles taller reduces how hard each bar has to push or pull.',
    knowledgeChecks: [
      {
        id: 'exp-bridge-kc-1',
        question:
          'Why does a bridge need firm ground supports at both ends?',
        options: [
          {
            id: 'a',
            label:
              'Supports push upward to balance the downward weight of traffic and keep the bridge from falling.',
            isCorrect: true,
          },
          {
            id: 'b',
            label:
              'Supports only hold the bridge in place when there is no traffic on it.',
            isCorrect: false,
          },
          {
            id: 'c',
            label:
              'Supports make the bridge lighter so trucks weigh less.',
            isCorrect: false,
          },
        ],
        explanation:
          'Everything pushing down on the bridge must be pushed back up by the supports at each end so the bridge stays balanced.',
      },
      {
        id: 'exp-bridge-kc-2',
        question:
          'Both the Low Triangle Truss and the Tall Triangle Truss cross the same 12 m river in Timber. Why does the Tall Triangle Truss stay safer under the same load?',
        options: [
          {
            id: 'a',
            label: 'Taller triangles give the bridge more depth, lowering the pushing and pulling force inside each bar.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'Taller bridges make the truck lighter.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'Tall trusses do not have any pulling forces.',
            isCorrect: false,
          },
        ],
        explanation:
          'Giving a truss more height increases its leverage against bending, which sharply lowers the force inside the top and bottom bars.',
      },
    ],
  },

  discoverer: {
    tier: 'discoverer',
    defaultPresetId: 'pratt-truss',
    defaultMaterialId: 'aluminum',
    defaultAreaCm2: 20,
    defaultVerticalLoadKN: 60,
    defaultHorizontalLoadKN: 0,
    defaultDistribution: 'single-node',
    introduction:
      'When a load presses down on a truss bridge, each triangular member acts like either a rope being stretched (tension) or a pillar being squeezed (compression). Move the load across the deck, click individual bars, and compare how Pratt, Howe, and Warren trusses carry forces.',
    learningObjectives: [
      'Distinguish tension (pulling) from compression (squeezing) and identify zero-force members.',
      'Trace how moving a load shifts upward support reactions between the left pin and right roller.',
      'Compare truss shapes and materials using strength, total mass, and structural efficiency.',
    ],
    prePrediction: {
      prompt:
        'A 60 kN truck drives onto the left quarter-span node (3 m from the left support, 9 m from the right support) of a 12 m Pratt truss. How do the two end supports share the upward reaction force?',
      subtitle: 'Predict first, then move the load to Quarter Span (3 m) and inspect the support arrows',
      options: [
        {
          id: 'disc-pred-closer-more',
          label:
            'The closer left support carries 45 kN (three-quarters of the load) and the farther right support carries 15 kN.',
          isScientificallyAccurate: true,
          feedback:
            'Exactly! Support reactions share weight inversely with distance: because the load is three times closer to the left support, the left support carries 3/4 of the 60 kN load (45 kN).',
        },
        {
          id: 'disc-pred-equal',
          label:
            'Both supports always carry exactly 30 kN each, no matter where the truck sits on the bridge.',
          isScientificallyAccurate: false,
          feedback:
            'Equal 30 kN reactions only happen when the load sits right at mid-span (6 m). Move the load to Quarter Span (3 m) below to watch the left reaction arrow grow!',
        },
        {
          id: 'disc-pred-farther-more',
          label:
            'The farther right support carries more weight because the truck has farther to travel.',
          isScientificallyAccurate: false,
          feedback:
            'Just like carrying a heavy pole with a friend, whoever stands closer to the hanging weight feels more of the downward force.',
        },
      ],
    },
    challenge: {
      id: 'disc-efficient-80kn-bridge',
      title: 'Discoverer Challenge: Build a Lightweight, Safe 80 kN Truss',
      goalText:
        'Configure a stable truss bridge that safely carries at least 80 kN of vertical load (Safety Factor ≥ 2.0) while keeping total bridge mass under 300 kg.',
      reasoningNote:
        'Simply picking the heaviest metal works for strength, but real bridge engineers also minimize weight for transport, foundations, and efficiency.',
      hint: 'Check why Steel exceeds 300 kg and why Timber is overstressed at 80 kN — then test Aluminum with a deep Warren, Pratt, or Howe truss.',
      checkComplete: ({result, verticalLoadDownKN}) =>
        result.valid &&
        verticalLoadDownKN >= 80 &&
        result.metrics !== null &&
        result.metrics.safetyRating === 'safe' &&
        result.metrics.totalMassKg < 300,
      successMessage:
        'Strong engineering balance! Your truss safely carries 80+ kN with Safety Factor ≥ 2.0 while staying under 300 kg total mass.',
    },
    underlyingPrincipleTitle: 'Load Paths, Tension, Compression & Support Reactions',
    underlyingPrincipleSummary:
      'Under downward traffic loads, the top chord of a simply supported truss is squeezed in compression while the bottom deck chord is stretched in tension. Diagonal bars carry vertical shear forces from the loaded joint step-by-step out to the supports. Reversing diagonal direction—as between Pratt and Howe trusses—flips those diagonals between tension and compression.',
    keyEquations: [
      {
        formula: 'R_A + R_B = P_vertical',
        explanation:
          'Upward support reactions at the left and right ends must add up to equal the total downward load.',
      },
      {
        formula: 'SF = σ_allow / |σ_max|',
        explanation:
          'Safety Factor compares the material’s allowable stress against the highest axial stress in any bar.',
      },
    ],
    knowledgeChecks: [
      {
        id: 'disc-bridge-kc-1',
        question:
          'Under a downward load at the center of a simply supported Pratt truss, what happens to the top chord and bottom chord?',
        options: [
          {
            id: 'a',
            label: 'The top chord is in compression (squeezed) and the bottom chord is in tension (stretched).',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'The top chord is in tension and the bottom chord is in compression.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'Both chords experience zero force.',
            isCorrect: false,
          },
        ],
        explanation:
          'Downward sag shortens the top of the truss (compression) and stretches the bottom deck (tension).',
      },
      {
        id: 'disc-bridge-kc-2',
        question:
          'Compare the Pratt and Howe trusses under a center vertical load. What changes when the interior diagonals slope down toward the center (Pratt) vs. up toward the center (Howe)?',
        options: [
          {
            id: 'a',
            label: 'Pratt interior diagonals carry tension, whereas Howe interior diagonals carry compression.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'The support reactions at the left and right abutments double in the Howe truss.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'All member forces become identical in sign and magnitude.',
            isCorrect: false,
          },
        ],
        explanation:
          'External support reactions depend only on the span and load, but flipping diagonal direction reverses the internal axial force sign in the interior diagonals and central vertical.',
      },
    ],
  },

  innovator: {
    tier: 'innovator',
    defaultPresetId: 'pratt-truss',
    defaultMaterialId: 'steel',
    defaultAreaCm2: 18,
    defaultVerticalLoadKN: 90,
    defaultHorizontalLoadKN: 15,
    defaultDistribution: 'single-node',
    introduction:
      'Analyze 2D pin-jointed trusses using static equilibrium (ΣFx = 0, ΣFy = 0, ΣM = 0), axial stress (σ = F/A), and Euler buckling stability (P_cr = π²EI / (KL)²) for slender compression members. Compare cross-section shapes, slenderness applicability limits, and statically determinate vs. indeterminate trusses.',
    learningObjectives: [
      'Verify global equilibrium (ΣFx = 0, ΣFy = 0, ΣM = 0) and distinguish determinate (m + r = 2j), unstable, and indeterminate trusses.',
      'Evaluate compression-member stability using Euler’s critical load P_cr = π²EI / (KL)², slenderness ratio λ = KL/r, and elastic applicability bounds.',
      'Explain why two members with the same material and cross-sectional area can have very different buckling capacities due to weak-axis moment of inertia I_min.',
    ],
    prePrediction: {
      prompt:
        'In a simply supported truss (left pin support, right vertical roller support), a rightward horizontal braking load of +20 kN is applied to the deck alongside a vertical load. Which support resists that 20 kN horizontal load?',
      subtitle: 'Predict using static equilibrium (ΣFx = 0), then test with Horizontal Load > 0 kN',
      options: [
        {
          id: 'inn-pred-pin-only',
          label:
            'Only the left pin support resists it (Rx = −20 kN); the roller support moves horizontally and produces zero horizontal reaction.',
          isScientificallyAccurate: true,
          feedback:
            'Correct! A vertical roller provides only a vertical reaction Ry, so ΣFx = 0 forces the pin support to resist 100% of the horizontal load (Rx = −20 kN).',
        },
        {
          id: 'inn-pred-split-half',
          label:
            'The pin and roller split it evenly (−10 kN each) because the bridge is symmetric.',
          isScientificallyAccurate: false,
          feedback:
            'Rollers are specifically built to allow thermal expansion horizontally—they cannot supply a horizontal reaction force, so all horizontal load travels into the pin abutment.',
        },
        {
          id: 'inn-pred-neither',
          label:
            'Horizontal loads cancel out inside the triangles and produce zero horizontal support reaction.',
          isScientificallyAccurate: false,
          feedback:
            'Internal member forces always come in equal-and-opposite action-reaction pairs; only an external horizontal reaction at the pin can satisfy ΣFx = 0.',
        },
      ],
    },
    challenge: {
      id: 'inn-cost-optimized-combined-load',
      title: 'Innovator Design Challenge: Budget-Constrained Combined-Load Truss',
      goalText:
        'Design a statically determinate truss carrying at least 100 kN vertical load AND at least 20 kN horizontal braking/wind load with Safety Factor ≥ 2.0 while keeping Estimated Material Cost ≤ $950.',
      reasoningNote:
        'Real structural engineering optimizes geometry, material properties, and cross-sectional area simultaneously—brute-force overbuilding blows the budget while under-sizing sacrifices safety.',
      hint: 'Start with Deep Warren or Pratt truss under 100 kN vertical + 20 kN horizontal load, then tune cross-sectional area A (try 14–18 cm²) and compare Steel vs. Aluminum.',
      checkComplete: ({
        result,
        verticalLoadDownKN,
        horizontalLoadRightKN,
      }) =>
        result.valid &&
        result.status === 'solved' &&
        verticalLoadDownKN >= 100 &&
        Math.abs(horizontalLoadRightKN) >= 20 &&
        result.metrics !== null &&
        result.metrics.safetyRating === 'safe' &&
        result.metrics.estimatedMaterialCostUsd <= 950,
      successMessage:
        'Design specification met! Your statically determinate truss balances combined vertical and horizontal loads at SF ≥ 2.0 while staying within the $950 material cost ceiling.',
    },
    underlyingPrincipleTitle: 'Static Equilibrium, Axial Stress & Euler Buckling Stability',
    underlyingPrincipleSummary:
      'Every pin joint satisfies two scalar equilibrium equations (ΣFx = 0, ΣFy = 0), uniquely determining bar forces when m + r = 2j. However, keeping axial compressive stress σ = F/A below σ_allow does not guarantee safety for slender compression bars: Euler critical load P_cr = π²EI_min / (KL)² depends on stiffness E, weak-axis second moment of area I_min, and inverse squared effective length 1/(KL)², and applies only when slenderness λ = KL/r stays in the elastic regime (λ ≥ C_c).',
    keyEquations: [
      {
        formula: 'ΣFx = 0,  ΣFy = 0,  ΣM_A = 0',
        explanation:
          'Global static equilibrium fixes the external pin (Rx, Ry) and roller (Ry) support reactions.',
      },
      {
        formula: 'm + r = 2j',
        explanation:
          'Maxwell’s necessary condition for static determinacy (< 2j is unstable; > 2j is statically indeterminate).',
      },
      {
        formula: 'σ = F / A = (10 · F_kN) / A_cm²  [MPa]',
        explanation:
          'Uniform axial stress in a pin-jointed bar (1 kN / 1 cm² = 10 MPa = 10 N/mm²).',
      },
      {
        formula: 'P_cr = π² E I_min / (K L)²  (λ = KL / r_min)',
        explanation:
          'Idealized elastic Euler buckling load about the weakest axis (K = 1.0 pinned–pinned). Valid only for slender elastic bars (λ ≥ C_c).',
      },
    ],
    knowledgeChecks: [
      {
        id: 'inn-bridge-kc-1',
        question:
          'Why does the X-Braced Redundant Truss (j = 8, m = 15, r = 3) fail static-equilibrium-only solving even though it is physically stiffer than a 4-bay Pratt truss?',
        options: [
          {
            id: 'a',
            label:
              'It has 18 unknowns (m + r) but only 16 static equilibrium equations (2j), so load sharing between crossed diagonals depends on member stiffness (EA/L).',
            isCorrect: true,
          },
          {
            id: 'b',
            label:
              'Adding extra diagonal bars always makes a truss collapse immediately.',
            isCorrect: false,
          },
          {
            id: 'c',
            label:
              'Its external support reactions can no longer satisfy ΣFy = 0.',
            isCorrect: false,
          },
        ],
        explanation:
          'Statically indeterminate trusses are often strong and redundant in real life, but static equilibrium alone cannot uniquely split forces among redundant members—stiffness compatibility equations are required.',
      },
      {
        id: 'inn-bridge-kc-2',
        question:
          'A steel truss member carries −112 kN in compression with cross-sectional area A = 16 cm² (σ_allow = 140 MPa). What is its axial stress and axial safety factor, and what major failure mode is still NOT guaranteed safe?',
        options: [
          {
            id: 'a',
            label: 'σ = −70 MPa, SF = 2.00; slender compression buckling is still NOT automatically ruled out.',
            isCorrect: true,
          },
          {
            id: 'b',
            label: 'σ = −7 MPa, SF = 20.0; every real-world failure mode is ruled out.',
            isCorrect: false,
          },
          {
            id: 'c',
            label: 'σ = +70 MPa (tension), SF = 2.00; buckling only occurs in tension bars.',
            isCorrect: false,
          },
        ],
        explanation:
          'σ = (10 × −112) / 16 = −70 MPa (compression), so axial SF = 140 / 70 = 2.00. However, long slender compression struts can buckle sideways below their material crushing stress.',
      },
      {
        id: 'inn-bridge-kc-3',
        question:
          'Two pinned–pinned steel compression bars have the exact same length (3.0 m) and exact same cross-sectional area (18 cm²): Bar A is a solid square (42.4 × 42.4 mm) and Bar B is a solid 2:1 rectangle (30.0 × 60.0 mm). How do their unbraced Euler buckling loads compare?',
        options: [
          {
            id: 'a',
            label:
              'Bar B has only half (50%) the buckling load of Bar A because it buckles about its weaker 30 mm axis (I_min = 13.5 cm⁴ vs. 27.0 cm⁴).',
            isCorrect: true,
          },
          {
            id: 'b',
            label:
              'Both bars have the exact same Euler buckling load because they share the same area A and material E.',
            isCorrect: false,
          },
          {
            id: 'c',
            label:
              'Bar B is twice as strong against buckling because its 60 mm strong axis always prevents bending in the thinner direction.',
            isCorrect: false,
          },
        ],
        explanation:
          'An unbraced rectangular column always buckles about its weakest principal axis (smallest second moment of area I_min = h·b³/12). Even with identical area A, thinning one face from 42.4 mm to 30.0 mm cuts I_min and P_cr in half.',
      },
    ],
  },
};

export function generateBridgeLiveExplanation(
  tier: AgeGroupId,
  preset: TrussPresetDefinition,
  result: TrussAnalysisResult,
  selectedMember: MemberForceResult | null
): {
  readonly headline: string;
  readonly summary: string;
  readonly detail: string;
} {
  if (!result.valid) {
    if (result.status === 'unstable') {
      return {
        headline:
          tier === 'explorer'
            ? 'Unstable Shape — This Bridge Needs Triangles!'
            : 'Structurally Unstable Mechanism (m + r < 2j)',
        summary:
          tier === 'explorer'
            ? 'Because this frame has open rectangles with hinged corners and no diagonal bars, it can fold sideways instead of standing firm.'
            : result.diagnosticDetail,
        detail:
          tier === 'explorer'
            ? 'Switch to one of the triangle-braced bridges to lock the shape and support the truck safely.'
            : 'Never confuse an unstable frame with a safe bridge: stability is a geometric requirement that material strength alone cannot fix.',
      };
    }

    if (result.status === 'indeterminate') {
      return {
        headline: `Statically Indeterminate Structure (Degree ${result.determinacyDelta})`,
        summary: result.diagnosticDetail,
        detail:
          'Real long-span bridges often use redundant bracing for extra resilience, but engineers analyze them with Matrix Stiffness / Finite Element software rather than hand statics alone.',
      };
    }

    return {
      headline: 'Configuration Rejected by Structural Solver',
      summary: result.message,
      detail: result.diagnosticDetail,
    };
  }

  const metrics = result.metrics!;
  if (metrics.safetyRating === 'unloaded') {
    return {
      headline:
        tier === 'explorer'
          ? `${preset.explorerName} Ready for Testing`
          : `${preset.name} Ready — Add Load to Analyze`,
      summary:
        tier === 'explorer'
          ? 'The bridge is steady on its left and right supports. Drag the truck weight slider up to see which bars work hardest.'
          : 'This configuration is statically determinate (m + r = 2j). Increase the vertical or horizontal load to inspect live axial forces, stresses, and reactions.',
      detail: preset.designNotes,
    };
  }

  const criticalMember =
    selectedMember ??
    result.members.find((m) => m.id === metrics.criticalMemberId) ??
    result.members[0];

  if (tier === 'explorer') {
    const stateWord =
      metrics.safetyRating === 'safe'
        ? 'Safe & Sturdy'
        : metrics.safetyRating === 'marginal'
        ? 'Working Hard (Low Margin)'
        : 'Overloaded — Too Much Force!';

    const memberAction =
      criticalMember.state === 'tension'
        ? 'being stretched (pulled)'
        : criticalMember.state === 'compression'
        ? 'being squeezed (pushed)'
        : 'resting with almost no load';

    return {
      headline: `${preset.explorerName}: ${stateWord}`,
      summary: `With ${metrics.totalAppliedVerticalLoadKN.toFixed(
        0
      )} kN pushing down on the ${result.material.shortName.toLowerCase()} bridge, bar ${
        criticalMember.label
      } is ${memberAction} the hardest.`,
      detail:
        metrics.safetyRating === 'overstressed'
          ? 'Try a taller triangle bridge, a lighter load, or a stronger material like Aluminum or Steel.'
          : metrics.safetyRating === 'marginal'
          ? 'It holds right now, but engineers want a bigger safety cushion (at least 2×) in case of heavier trucks or gusts.'
          : 'Every triangular bar shares the load down to the ground supports with plenty of safety margin to spare.',
    };
  }

  if (tier === 'discoverer') {
    return {
      headline: `${preset.name}: ${
        metrics.safetyRating === 'safe'
          ? 'Within Design Target'
          : metrics.safetyRating === 'marginal'
          ? 'Below 2.0 Safety Target'
          : 'Allowable Axial Stress Exceeded'
      }`,
      summary: `Peak tension is ${metrics.maxTensionKN.toFixed(
        1
      )} kN and peak compression is ${metrics.maxCompressionKN.toFixed(
        1
      )} kN across ${preset.members.length} bars (${
        metrics.tensionMemberCount
      } tension, ${metrics.compressionMemberCount} compression, ${
        metrics.zeroForceMemberCount
      } zero-force).`,
      detail: `Governing bar ${metrics.criticalMemberLabel ?? '—'} reaches ${metrics.maxAbsStressMPa.toFixed(
        1
      )} MPa against ${result.material.shortName}’s ${
        result.material.allowableStressMPa
      } MPa limit (Safety Factor = ${
        metrics.minSafetyFactor?.toFixed(2) ?? '—'
      }).`,
    };
  }

  return {
    headline: `${preset.name} — Static Equilibrium Verified (SF = ${
      metrics.minSafetyFactor?.toFixed(2) ?? '—'
    })`,
    summary: `Governing member ${
      metrics.criticalMemberLabel ?? '—'
    } carries |σ_max| = ${metrics.maxAbsStressMPa.toFixed(2)} MPa (${(
      (metrics.maxAbsStressMPa / result.material.allowableStressMPa) *
      100
    ).toFixed(1)}% of ${result.material.allowableStressMPa} MPa allowable stress) with peak linear-elastic deflection ${metrics.maxDeflectionMm.toFixed(
      2
    )} mm.`,
    detail: metrics.hasBucklingCaution
      ? `Note: ${metrics.compressionMemberCount} member(s) carry compression (peak ${metrics.maxCompressionKN.toFixed(
          1
        )} kN). Remember that a simple axial stress check does not automatically guard against Euler buckling in slender compression bars.`
      : `Total structural mass is ${metrics.totalMassKg.toFixed(
          1
        )} kg (est. raw material cost $${metrics.estimatedMaterialCostUsd.toFixed(
          0
        )}) with axial capacity-to-self-weight ratio ${
          metrics.strengthToWeightRatio?.toFixed(1) ?? '—'
        }×.`,
  };
}
