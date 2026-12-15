/**
 * Genustride Learn — 2D Pin-Jointed Truss Structural Engineering Engine
 *
 * Pure TypeScript structural mechanics engine with zero React or DOM dependencies.
 * Computes exact static equilibrium support reactions, axial member forces,
 * tension/compression states, axial stresses, safety factors, material usage,
 * and linear-elastic nodal deflections for 2D pin-jointed trusses.
 *
 * Units (SI Engineering):
 * - Coordinates & member lengths (L): meters (m)
 * - External nodal loads (Px, Py), support reactions (Rx, Ry), axial forces (F): kilonewtons (kN)
 *   Sign convention for loads & reactions: +x rightward, +y upward (gravity loads are negative Py).
 *   Sign convention for axial member forces: +F = Tension (pulling), -F = Compression (pushing).
 * - Cross-sectional area (A): square centimeters (cm²), where 1 cm² = 100 mm² = 1e-4 m²
 * - Axial stress (σ): megapascals (MPa = N/mm²), computed as σ = (10 · F_kN) / A_cm2
 * - Young's modulus (E): gigapascals (GPa)
 * - Density (ρ): kg/m³
 * - Nodal elastic displacements (ux, uy): millimeters (mm)
 *
 * Documented Simplifying Assumptions (Idealized Educational Model):
 * 1. All members are straight, uniform, idealized pin-jointed axial elements (no bending moments in bars).
 * 2. External loads are applied strictly at nodes; structural self-weight is reported separately
 *    for efficiency metrics and excluded from the nodal load vector unless explicitly added as loads.
 * 3. Material behavior is simplified linear elastic up to the stated allowable axial stress.
 * 4. Buckling of slender compression members is NOT automatically captured by a simple axial stress check
 *    (σ ≤ σ_allow). Real compression struts can fail by Euler/inelastic buckling before material crushing.
 * 5. Dynamic impact, cyclic fatigue, gusset/bolt connection failure, thermal expansion, and foundation
 *    settlement are outside the scope of this static 2D model.
 */

import type {AgeGroupId} from '@/lib/learning-taxonomy';

export type SupportType = 'none' | 'pin' | 'roller-y' | 'roller-x';

export type StructuralMaterialId = 'timber' | 'aluminum' | 'steel';

export type MemberForceState = 'tension' | 'compression' | 'zero';

export type SolverStatus =
  | 'solved'
  | 'unstable'
  | 'indeterminate'
  | 'singular'
  | 'invalid';

export type SafetyRating = 'unloaded' | 'safe' | 'marginal' | 'overstressed';

export interface TrussNodeDefinition {
  readonly id: string;
  readonly label: string;
  readonly x: number; // meters
  readonly y: number; // meters
  readonly support: SupportType;
  readonly loadable?: boolean;
  readonly deckPositionLabel?: string;
}

export interface TrussMemberDefinition {
  readonly id: string;
  readonly label: string;
  readonly startNodeId: string;
  readonly endNodeId: string;
  readonly role: 'bottom-chord' | 'top-chord' | 'diagonal' | 'vertical' | 'end-post';
}

export interface NodalLoad {
  readonly nodeId: string;
  readonly fxKN: number; // + right, - left
  readonly fyKN: number; // + up, - down (gravity load is negative)
}

export interface StructuralMaterial {
  readonly id: StructuralMaterialId;
  readonly name: string;
  readonly shortName: string;
  readonly allowableStressMPa: number;
  readonly youngsModulusGPa: number;
  readonly densityKgPerM3: number;
  readonly costPerKgUsd: number;
  readonly description: string;
  readonly engineeringNote: string;
}

export interface TrussPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly explorerName: string;
  readonly shortSummary: string;
  readonly explorerSummary: string;
  readonly structuralClass: 'determinate' | 'unstable-mechanism' | 'indeterminate';
  readonly spanM: number;
  readonly heightM: number;
  readonly availableTiers: readonly AgeGroupId[];
  readonly defaultLoadNodeId: string;
  readonly nodes: readonly TrussNodeDefinition[];
  readonly members: readonly TrussMemberDefinition[];
  readonly designNotes: string;
}

export interface TrussAnalysisInput {
  readonly nodes: readonly TrussNodeDefinition[];
  readonly members: readonly TrussMemberDefinition[];
  readonly loads: readonly NodalLoad[];
  readonly materialId: StructuralMaterialId;
  readonly crossSectionAreaCm2: number;
}

export interface NodeReactionResult {
  readonly nodeId: string;
  readonly label: string;
  readonly support: SupportType;
  readonly rxKN: number;
  readonly ryKN: number;
}

export interface NodeDisplacementResult {
  readonly nodeId: string;
  readonly uxMm: number;
  readonly uyMm: number;
  readonly magnitudeMm: number;
}

export interface MemberForceResult {
  readonly id: string;
  readonly label: string;
  readonly startNodeId: string;
  readonly endNodeId: string;
  readonly role: TrussMemberDefinition['role'];
  readonly lengthM: number;
  readonly angleDeg: number; // angle of member from horizontal [0, 90]
  readonly cosTheta: number;
  readonly sinTheta: number;
  readonly axialForceKN: number; // + tension, - compression
  readonly absForceKN: number;
  readonly state: MemberForceState;
  readonly stressMPa: number; // signed axial stress
  readonly absStressMPa: number;
  readonly utilizationRatio: number; // |σ| / σ_allow
  readonly safetyFactor: number | null; // null when unloaded / zero-force
  readonly isOverstressed: boolean;
  readonly bucklingCaution: boolean; // true when in significant compression
}

export interface JointEquilibriumCheck {
  readonly nodeId: string;
  readonly sumFxKN: number;
  readonly sumFyKN: number;
  readonly residualKN: number;
}

export interface GlobalEquilibriumCheck {
  readonly sumExternalFxKN: number;
  readonly sumExternalFyKN: number;
  readonly sumReactionFxKN: number;
  readonly sumReactionFyKN: number;
  readonly netFxKN: number;
  readonly netFyKN: number;
  readonly netMomentAboutOriginKNm: number;
  readonly maxJointResidualKN: number;
  readonly isEquilibriumVerified: boolean;
}

export interface StructuralMetrics {
  readonly totalMaterialLengthM: number;
  readonly totalVolumeM3: number;
  readonly totalMassKg: number;
  readonly selfWeightKN: number;
  readonly estimatedMaterialCostUsd: number;
  readonly totalAppliedVerticalLoadKN: number;
  readonly totalAppliedHorizontalLoadKN: number;
  readonly totalAppliedLoadMagnitudeKN: number;
  readonly maxTensionKN: number;
  readonly maxCompressionKN: number;
  readonly maxAbsStressMPa: number;
  readonly criticalMemberId: string | null;
  readonly criticalMemberLabel: string | null;
  readonly minSafetyFactor: number | null;
  readonly safetyRating: SafetyRating;
  readonly maxDeflectionMm: number;
  readonly estimatedAxialCapacityKN: number | null;
  readonly strengthToWeightRatio: number | null;
  readonly loadPerKgKN: number | null;
  readonly tensionMemberCount: number;
  readonly compressionMemberCount: number;
  readonly zeroForceMemberCount: number;
  readonly overstressedMemberCount: number;
  readonly hasBucklingCaution: boolean;
}

export interface TrussAnalysisResult {
  readonly status: SolverStatus;
  readonly valid: boolean;
  readonly message: string;
  readonly diagnosticDetail: string;
  readonly jointCount: number;
  readonly memberCount: number;
  readonly reactionCount: number;
  readonly determinacyFormula: string;
  readonly determinacyDelta: number; // (m + r) - 2j
  readonly material: StructuralMaterial;
  readonly crossSectionAreaCm2: number;
  readonly reactions: readonly NodeReactionResult[];
  readonly members: readonly MemberForceResult[];
  readonly displacements: readonly NodeDisplacementResult[];
  readonly jointChecks: readonly JointEquilibriumCheck[];
  readonly equilibrium: GlobalEquilibriumCheck | null;
  readonly metrics: StructuralMetrics | null;
}

export const TARGET_SAFETY_FACTOR = 2.0;
export const ZERO_FORCE_TOLERANCE_KN = 1e-4;
export const EQUILIBRIUM_FORCE_TOLERANCE_KN = 1e-5;
export const EQUILIBRIUM_MOMENT_TOLERANCE_KNM = 1e-4;
export const GRAVITY_MPS2 = 9.81;

export const BRIDGE_MODEL_ASSUMPTIONS: readonly string[] = [
  'Members are idealized as straight, pin-jointed axial elements carrying only tension or compression (no internal bending moments).',
  'All external loads are applied directly at truss joints (nodes); structural self-weight is tracked separately for mass and efficiency comparisons.',
  'Material response is modeled as linear elastic up to a simplified allowable axial stress (σ_allow).',
  'Slender compression buckling is NOT automatically captured by a simple axial stress check (σ ≤ σ_allow); a high axial safety factor does not prove immunity from buckling.',
  'Dynamic vehicle impact, cyclic fatigue, bolt/gusset connection failure, wind flutter, and foundation settlement are outside this static 2D model.',
];

export const STRUCTURAL_MATERIALS: Readonly<
  Record<StructuralMaterialId, StructuralMaterial>
> = {
  timber: {
    id: 'timber',
    name: 'Structural Timber (Glulam)',
    shortName: 'Timber',
    allowableStressMPa: 20,
    youngsModulusGPa: 11,
    densityKgPerM3: 550,
    costPerKgUsd: 1.5,
    description:
      'Lightweight, economical renewable wood laminate suited for light footbridges and short spans.',
    engineeringNote:
      'Low mass and low raw cost, but lower allowable stress (20 MPa) and lower stiffness (11 GPa) mean heavier loads cause higher stress and larger sag.',
  },
  aluminum: {
    id: 'aluminum',
    name: 'Aluminum Alloy (6061-T6)',
    shortName: 'Aluminum',
    allowableStressMPa: 85,
    youngsModulusGPa: 69,
    densityKgPerM3: 2700,
    costPerKgUsd: 4.2,
    description:
      'Corrosion-resistant, high strength-to-weight metal used in portable and lightweight structures.',
    engineeringNote:
      'Stronger per kilogram than steel (85 MPa at 2,700 kg/m³), offering excellent weight efficiency at a higher material cost per kilogram.',
  },
  steel: {
    id: 'steel',
    name: 'Structural Steel (A36)',
    shortName: 'Steel',
    allowableStressMPa: 140,
    youngsModulusGPa: 200,
    densityKgPerM3: 7850,
    costPerKgUsd: 1.65,
    description:
      'High-strength, high-stiffness alloy standard in heavy highway and railway truss bridges.',
    engineeringNote:
      'Highest allowable stress (140 MPa) and highest stiffness (200 GPa) for minimal elastic sag, though its higher density increases structural mass.',
  },
};

export const STRUCTURAL_MATERIAL_LIST: readonly StructuralMaterial[] = [
  STRUCTURAL_MATERIALS.timber,
  STRUCTURAL_MATERIALS.aluminum,
  STRUCTURAL_MATERIALS.steel,
];

/**
 * Curated, verified 12 m span truss configurations for fair side-by-side comparison.
 * Includes 5 statically determinate trusses (m + r = 2j) plus 2 explicit diagnostic
 * presets (an unstable unbraced frame and a statically indeterminate X-braced truss)
 * so learners can observe structural stability and static determinacy directly.
 */
export const TRUSS_PRESETS: readonly TrussPresetDefinition[] = [
  {
    id: 'king-post',
    name: 'King-Post Truss',
    explorerName: 'Simple Triangle Bridge',
    shortSummary:
      'Single peak with two main triangles and a central tension post (j = 4, m = 5, r = 3).',
    explorerSummary:
      'Two big triangles meet at the top peak, with a center rod holding up the middle of the deck.',
    structuralClass: 'determinate',
    spanM: 12,
    heightM: 3.0,
    availableTiers: ['explorer', 'discoverer', 'innovator'],
    defaultLoadNodeId: 'N2',
    nodes: [
      {id: 'N1', label: 'A (Pin)', x: 0, y: 0, support: 'pin'},
      {
        id: 'N2',
        label: 'B (Mid-Deck)',
        x: 6,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Center (6 m)',
      },
      {id: 'N3', label: 'C (Roller)', x: 12, y: 0, support: 'roller-y'},
      {id: 'N4', label: 'D (Peak)', x: 6, y: 3, support: 'none'},
    ],
    members: [
      {id: 'M1', label: 'A–B (Left Deck)', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
      {id: 'M2', label: 'B–C (Right Deck)', startNodeId: 'N2', endNodeId: 'N3', role: 'bottom-chord'},
      {id: 'M3', label: 'A–D (Left Rafter)', startNodeId: 'N1', endNodeId: 'N4', role: 'end-post'},
      {id: 'M4', label: 'C–D (Right Rafter)', startNodeId: 'N3', endNodeId: 'N4', role: 'end-post'},
      {id: 'M5', label: 'B–D (King Post)', startNodeId: 'N2', endNodeId: 'N4', role: 'vertical'},
    ],
    designNotes:
      'Minimal statically determinate triangle truss. Uses the least total material length, ideal for tracing joint equilibrium by hand, though long 6 m rafters carry large compression.',
  },
  {
    id: 'warren-shallow',
    name: 'Shallow Warren Truss (2.0 m)',
    explorerName: 'Low Triangle Truss',
    shortSummary:
      'Three-bay alternating triangles with shallow 2.0 m height (j = 7, m = 11, r = 3).',
    explorerSummary:
      'A low row of linked triangles across the river. Uses less bar length, but each bar works harder.',
    structuralClass: 'determinate',
    spanM: 12,
    heightM: 2.0,
    availableTiers: ['explorer', 'discoverer', 'innovator'],
    defaultLoadNodeId: 'N2',
    nodes: [
      {id: 'N1', label: 'A (Pin)', x: 0, y: 0, support: 'pin'},
      {
        id: 'N2',
        label: 'B (Deck 4 m)',
        x: 4,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Left-Third (4 m)',
      },
      {
        id: 'N3',
        label: 'C (Deck 8 m)',
        x: 8,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Right-Third (8 m)',
      },
      {id: 'N4', label: 'D (Roller)', x: 12, y: 0, support: 'roller-y'},
      {id: 'N5', label: 'E (Top 2 m)', x: 2, y: 2, support: 'none'},
      {id: 'N6', label: 'F (Top 6 m)', x: 6, y: 2, support: 'none'},
      {id: 'N7', label: 'G (Top 10 m)', x: 10, y: 2, support: 'none'},
    ],
    members: [
      {id: 'M1', label: 'A–B (Bottom Left)', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
      {id: 'M2', label: 'B–C (Bottom Mid)', startNodeId: 'N2', endNodeId: 'N3', role: 'bottom-chord'},
      {id: 'M3', label: 'C–D (Bottom Right)', startNodeId: 'N3', endNodeId: 'N4', role: 'bottom-chord'},
      {id: 'M4', label: 'E–F (Top Left)', startNodeId: 'N5', endNodeId: 'N6', role: 'top-chord'},
      {id: 'M5', label: 'F–G (Top Right)', startNodeId: 'N6', endNodeId: 'N7', role: 'top-chord'},
      {id: 'M6', label: 'A–E (End Diag L)', startNodeId: 'N1', endNodeId: 'N5', role: 'end-post'},
      {id: 'M7', label: 'E–B (Diag 1)', startNodeId: 'N5', endNodeId: 'N2', role: 'diagonal'},
      {id: 'M8', label: 'B–F (Diag 2)', startNodeId: 'N2', endNodeId: 'N6', role: 'diagonal'},
      {id: 'M9', label: 'F–C (Diag 3)', startNodeId: 'N6', endNodeId: 'N3', role: 'diagonal'},
      {id: 'M10', label: 'C–G (Diag 4)', startNodeId: 'N3', endNodeId: 'N7', role: 'diagonal'},
      {id: 'M11', label: 'G–D (End Diag R)', startNodeId: 'N7', endNodeId: 'N4', role: 'end-post'},
    ],
    designNotes:
      'Demonstrates span-to-depth trade-off: reducing truss height to 2.0 m saves slight diagonal length, but forces in the top and bottom chords increase sharply because internal bending resistance scales with height.',
  },
  {
    id: 'warren-deep',
    name: 'Deep Warren Truss (3.5 m)',
    explorerName: 'Tall Triangle Truss',
    shortSummary:
      'Three-bay near-equilateral Warren truss with 3.5 m height (j = 7, m = 11, r = 3).',
    explorerSummary:
      'Taller linked triangles give the bridge deep shape strength, lowering the force on every bar.',
    structuralClass: 'determinate',
    spanM: 12,
    heightM: 3.5,
    availableTiers: ['explorer', 'discoverer', 'innovator'],
    defaultLoadNodeId: 'N2',
    nodes: [
      {id: 'N1', label: 'A (Pin)', x: 0, y: 0, support: 'pin'},
      {
        id: 'N2',
        label: 'B (Deck 4 m)',
        x: 4,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Left-Third (4 m)',
      },
      {
        id: 'N3',
        label: 'C (Deck 8 m)',
        x: 8,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Right-Third (8 m)',
      },
      {id: 'N4', label: 'D (Roller)', x: 12, y: 0, support: 'roller-y'},
      {id: 'N5', label: 'E (Top 2 m)', x: 2, y: 3.5, support: 'none'},
      {id: 'N6', label: 'F (Top 6 m)', x: 6, y: 3.5, support: 'none'},
      {id: 'N7', label: 'G (Top 10 m)', x: 10, y: 3.5, support: 'none'},
    ],
    members: [
      {id: 'M1', label: 'A–B (Bottom Left)', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
      {id: 'M2', label: 'B–C (Bottom Mid)', startNodeId: 'N2', endNodeId: 'N3', role: 'bottom-chord'},
      {id: 'M3', label: 'C–D (Bottom Right)', startNodeId: 'N3', endNodeId: 'N4', role: 'bottom-chord'},
      {id: 'M4', label: 'E–F (Top Left)', startNodeId: 'N5', endNodeId: 'N6', role: 'top-chord'},
      {id: 'M5', label: 'F–G (Top Right)', startNodeId: 'N6', endNodeId: 'N7', role: 'top-chord'},
      {id: 'M6', label: 'A–E (End Diag L)', startNodeId: 'N1', endNodeId: 'N5', role: 'end-post'},
      {id: 'M7', label: 'E–B (Diag 1)', startNodeId: 'N5', endNodeId: 'N2', role: 'diagonal'},
      {id: 'M8', label: 'B–F (Diag 2)', startNodeId: 'N2', endNodeId: 'N6', role: 'diagonal'},
      {id: 'M9', label: 'F–C (Diag 3)', startNodeId: 'N6', endNodeId: 'N3', role: 'diagonal'},
      {id: 'M10', label: 'C–G (Diag 4)', startNodeId: 'N3', endNodeId: 'N7', role: 'diagonal'},
      {id: 'M11', label: 'G–D (End Diag R)', startNodeId: 'N7', endNodeId: 'N4', role: 'end-post'},
    ],
    designNotes:
      'Near-60° triangles provide high structural efficiency: increasing depth from 2.0 m to 3.5 m cuts peak chord forces nearly in half for only ~19% more material length.',
  },
  {
    id: 'pratt-truss',
    name: 'Pratt Truss (4-Bay)',
    explorerName: 'Pratt Truss',
    shortSummary:
      'Four-bay bridge with interior diagonals sloping down toward center (j = 8, m = 13, r = 3).',
    explorerSummary:
      'A classic steel bridge design where inner diagonal bars pull in tension under downward weight.',
    structuralClass: 'determinate',
    spanM: 12,
    heightM: 3.0,
    availableTiers: ['discoverer', 'innovator'],
    defaultLoadNodeId: 'N3',
    nodes: [
      {id: 'N1', label: 'A (Pin)', x: 0, y: 0, support: 'pin'},
      {
        id: 'N2',
        label: 'B (Deck 3 m)',
        x: 3,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Quarter Span (3 m)',
      },
      {
        id: 'N3',
        label: 'C (Mid-Deck 6 m)',
        x: 6,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Center (6 m)',
      },
      {
        id: 'N4',
        label: 'D (Deck 9 m)',
        x: 9,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Three-Quarter (9 m)',
      },
      {id: 'N5', label: 'E (Roller)', x: 12, y: 0, support: 'roller-y'},
      {id: 'N6', label: 'F (Top 3 m)', x: 3, y: 3, support: 'none'},
      {id: 'N7', label: 'G (Top 6 m)', x: 6, y: 3, support: 'none'},
      {id: 'N8', label: 'H (Top 9 m)', x: 9, y: 3, support: 'none'},
    ],
    members: [
      {id: 'M1', label: 'A–B (Bot 1)', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
      {id: 'M2', label: 'B–C (Bot 2)', startNodeId: 'N2', endNodeId: 'N3', role: 'bottom-chord'},
      {id: 'M3', label: 'C–D (Bot 3)', startNodeId: 'N3', endNodeId: 'N4', role: 'bottom-chord'},
      {id: 'M4', label: 'D–E (Bot 4)', startNodeId: 'N4', endNodeId: 'N5', role: 'bottom-chord'},
      {id: 'M5', label: 'F–G (Top Left)', startNodeId: 'N6', endNodeId: 'N7', role: 'top-chord'},
      {id: 'M6', label: 'G–H (Top Right)', startNodeId: 'N7', endNodeId: 'N8', role: 'top-chord'},
      {id: 'M7', label: 'A–F (End Post L)', startNodeId: 'N1', endNodeId: 'N6', role: 'end-post'},
      {id: 'M8', label: 'E–H (End Post R)', startNodeId: 'N5', endNodeId: 'N8', role: 'end-post'},
      {id: 'M9', label: 'B–F (Vert L)', startNodeId: 'N2', endNodeId: 'N6', role: 'vertical'},
      {id: 'M10', label: 'C–G (Vert Mid)', startNodeId: 'N3', endNodeId: 'N7', role: 'vertical'},
      {id: 'M11', label: 'D–H (Vert R)', startNodeId: 'N4', endNodeId: 'N8', role: 'vertical'},
      {id: 'M12', label: 'F–C (Diag L)', startNodeId: 'N6', endNodeId: 'N3', role: 'diagonal'},
      {id: 'M13', label: 'H–C (Diag R)', startNodeId: 'N8', endNodeId: 'N3', role: 'diagonal'},
    ],
    designNotes:
      'Classic Pratt arrangement: longer interior diagonals carry tension under gravity loads (avoiding long-member buckling), while shorter verticals handle compression or act as zero-force members under pure mid-span load.',
  },
  {
    id: 'howe-truss',
    name: 'Howe Truss (4-Bay)',
    explorerName: 'Howe Truss',
    shortSummary:
      'Four-bay bridge with interior diagonals sloping up toward center (j = 8, m = 13, r = 3).',
    explorerSummary:
      'Similar outline to the Pratt truss, but flipped inner diagonals push in compression while the center vertical pulls.',
    structuralClass: 'determinate',
    spanM: 12,
    heightM: 3.0,
    availableTiers: ['discoverer', 'innovator'],
    defaultLoadNodeId: 'N3',
    nodes: [
      {id: 'N1', label: 'A (Pin)', x: 0, y: 0, support: 'pin'},
      {
        id: 'N2',
        label: 'B (Deck 3 m)',
        x: 3,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Quarter Span (3 m)',
      },
      {
        id: 'N3',
        label: 'C (Mid-Deck 6 m)',
        x: 6,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Center (6 m)',
      },
      {
        id: 'N4',
        label: 'D (Deck 9 m)',
        x: 9,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Three-Quarter (9 m)',
      },
      {id: 'N5', label: 'E (Roller)', x: 12, y: 0, support: 'roller-y'},
      {id: 'N6', label: 'F (Top 3 m)', x: 3, y: 3, support: 'none'},
      {id: 'N7', label: 'G (Top 6 m)', x: 6, y: 3, support: 'none'},
      {id: 'N8', label: 'H (Top 9 m)', x: 9, y: 3, support: 'none'},
    ],
    members: [
      {id: 'M1', label: 'A–B (Bot 1)', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
      {id: 'M2', label: 'B–C (Bot 2)', startNodeId: 'N2', endNodeId: 'N3', role: 'bottom-chord'},
      {id: 'M3', label: 'C–D (Bot 3)', startNodeId: 'N3', endNodeId: 'N4', role: 'bottom-chord'},
      {id: 'M4', label: 'D–E (Bot 4)', startNodeId: 'N4', endNodeId: 'N5', role: 'bottom-chord'},
      {id: 'M5', label: 'F–G (Top Left)', startNodeId: 'N6', endNodeId: 'N7', role: 'top-chord'},
      {id: 'M6', label: 'G–H (Top Right)', startNodeId: 'N7', endNodeId: 'N8', role: 'top-chord'},
      {id: 'M7', label: 'A–F (End Post L)', startNodeId: 'N1', endNodeId: 'N6', role: 'end-post'},
      {id: 'M8', label: 'E–H (End Post R)', startNodeId: 'N5', endNodeId: 'N8', role: 'end-post'},
      {id: 'M9', label: 'B–F (Vert L)', startNodeId: 'N2', endNodeId: 'N6', role: 'vertical'},
      {id: 'M10', label: 'C–G (Vert Mid)', startNodeId: 'N3', endNodeId: 'N7', role: 'vertical'},
      {id: 'M11', label: 'D–H (Vert R)', startNodeId: 'N4', endNodeId: 'N8', role: 'vertical'},
      {id: 'M12', label: 'B–G (Diag L)', startNodeId: 'N2', endNodeId: 'N7', role: 'diagonal'},
      {id: 'M13', label: 'D–G (Diag R)', startNodeId: 'N4', endNodeId: 'N7', role: 'diagonal'},
    ],
    designNotes:
      'Reversing the interior diagonals flips them into compression while turning the central vertical into a tension hanger—historically favored for timber diagonals paired with iron vertical tension rods.',
  },
  {
    id: 'unbraced-frame',
    name: 'Unbraced Rectangular Frame (Unstable)',
    explorerName: 'Square Frame (No Triangles)',
    shortSummary:
      'Two rectangular bays with pin joints and no diagonals (j = 6, m = 7, r = 3 → m + r < 2j).',
    explorerSummary:
      'Made only of rectangles with no diagonal bars. Because pin-jointed squares can fold sideways, this bridge is unstable!',
    structuralClass: 'unstable-mechanism',
    spanM: 12,
    heightM: 3.0,
    availableTiers: ['explorer', 'discoverer', 'innovator'],
    defaultLoadNodeId: 'N2',
    nodes: [
      {id: 'N1', label: 'A (Pin)', x: 0, y: 0, support: 'pin'},
      {
        id: 'N2',
        label: 'B (Mid-Deck)',
        x: 6,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Center (6 m)',
      },
      {id: 'N3', label: 'C (Roller)', x: 12, y: 0, support: 'roller-y'},
      {id: 'N4', label: 'D (Top L)', x: 0, y: 3, support: 'none'},
      {id: 'N5', label: 'E (Top Mid)', x: 6, y: 3, support: 'none'},
      {id: 'N6', label: 'F (Top R)', x: 12, y: 3, support: 'none'},
    ],
    members: [
      {id: 'M1', label: 'A–B (Bot L)', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
      {id: 'M2', label: 'B–C (Bot R)', startNodeId: 'N2', endNodeId: 'N3', role: 'bottom-chord'},
      {id: 'M3', label: 'D–E (Top L)', startNodeId: 'N4', endNodeId: 'N5', role: 'top-chord'},
      {id: 'M4', label: 'E–F (Top R)', startNodeId: 'N5', endNodeId: 'N6', role: 'top-chord'},
      {id: 'M5', label: 'A–D (Vert L)', startNodeId: 'N1', endNodeId: 'N4', role: 'vertical'},
      {id: 'M6', label: 'B–E (Vert Mid)', startNodeId: 'N2', endNodeId: 'N5', role: 'vertical'},
      {id: 'M7', label: 'C–F (Vert R)', startNodeId: 'N3', endNodeId: 'N6', role: 'vertical'},
    ],
    designNotes:
      'Instructive failure case: with 6 pin joints (12 equations) and only 7 members + 3 reactions (10 unknowns), this frame is a kinematic mechanism that collapses without triangular bracing.',
  },
  {
    id: 'indeterminate-x-truss',
    name: 'X-Braced Redundant Truss (Indeterminate)',
    explorerName: 'Extra Cross-Braced Truss',
    shortSummary:
      'Four-bay truss with both Pratt and Howe diagonals (j = 8, m = 15, r = 3 → m + r > 2j).',
    explorerSummary:
      'Has extra overlapping diagonal bars—rigid, but requires advanced stiffness analysis beyond simple statics.',
    structuralClass: 'indeterminate',
    spanM: 12,
    heightM: 3.0,
    availableTiers: ['innovator'],
    defaultLoadNodeId: 'N3',
    nodes: [
      {id: 'N1', label: 'A (Pin)', x: 0, y: 0, support: 'pin'},
      {
        id: 'N2',
        label: 'B (Deck 3 m)',
        x: 3,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Quarter Span (3 m)',
      },
      {
        id: 'N3',
        label: 'C (Mid-Deck 6 m)',
        x: 6,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Center (6 m)',
      },
      {
        id: 'N4',
        label: 'D (Deck 9 m)',
        x: 9,
        y: 0,
        support: 'none',
        loadable: true,
        deckPositionLabel: 'Three-Quarter (9 m)',
      },
      {id: 'N5', label: 'E (Roller)', x: 12, y: 0, support: 'roller-y'},
      {id: 'N6', label: 'F (Top 3 m)', x: 3, y: 3, support: 'none'},
      {id: 'N7', label: 'G (Top 6 m)', x: 6, y: 3, support: 'none'},
      {id: 'N8', label: 'H (Top 9 m)', x: 9, y: 3, support: 'none'},
    ],
    members: [
      {id: 'M1', label: 'A–B (Bot 1)', startNodeId: 'N1', endNodeId: 'N2', role: 'bottom-chord'},
      {id: 'M2', label: 'B–C (Bot 2)', startNodeId: 'N2', endNodeId: 'N3', role: 'bottom-chord'},
      {id: 'M3', label: 'C–D (Bot 3)', startNodeId: 'N3', endNodeId: 'N4', role: 'bottom-chord'},
      {id: 'M4', label: 'D–E (Bot 4)', startNodeId: 'N4', endNodeId: 'N5', role: 'bottom-chord'},
      {id: 'M5', label: 'F–G (Top Left)', startNodeId: 'N6', endNodeId: 'N7', role: 'top-chord'},
      {id: 'M6', label: 'G–H (Top Right)', startNodeId: 'N7', endNodeId: 'N8', role: 'top-chord'},
      {id: 'M7', label: 'A–F (End Post L)', startNodeId: 'N1', endNodeId: 'N6', role: 'end-post'},
      {id: 'M8', label: 'E–H (End Post R)', startNodeId: 'N5', endNodeId: 'N8', role: 'end-post'},
      {id: 'M9', label: 'B–F (Vert L)', startNodeId: 'N2', endNodeId: 'N6', role: 'vertical'},
      {id: 'M10', label: 'C–G (Vert Mid)', startNodeId: 'N3', endNodeId: 'N7', role: 'vertical'},
      {id: 'M11', label: 'D–H (Vert R)', startNodeId: 'N4', endNodeId: 'N8', role: 'vertical'},
      {id: 'M12', label: 'F–C (Pratt L)', startNodeId: 'N6', endNodeId: 'N3', role: 'diagonal'},
      {id: 'M13', label: 'H–C (Pratt R)', startNodeId: 'N8', endNodeId: 'N3', role: 'diagonal'},
      {id: 'M14', label: 'B–G (Howe L)', startNodeId: 'N2', endNodeId: 'N7', role: 'diagonal'},
      {id: 'M15', label: 'D–G (Howe R)', startNodeId: 'N4', endNodeId: 'N7', role: 'diagonal'},
    ],
    designNotes:
      'Statically indeterminate to degree 2 (m + r = 18 > 2j = 16). Static equilibrium equations alone cannot uniquely separate how load splits between the crossed diagonals—requires stiffness/compatibility methods (e.g., Direct Stiffness / FEA).',
  },
];

export function getTrussPresetById(id: string): TrussPresetDefinition {
  return TRUSS_PRESETS.find((p) => p.id === id) ?? TRUSS_PRESETS[0];
}

export function getTrussPresetsForTier(
  tier: AgeGroupId
): readonly TrussPresetDefinition[] {
  return TRUSS_PRESETS.filter((preset) => preset.availableTiers.includes(tier));
}

export function getSupportReactionCount(support: SupportType): number {
  switch (support) {
    case 'pin':
      return 2;
    case 'roller-y':
    case 'roller-x':
      return 1;
    case 'none':
    default:
      return 0;
  }
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function cleanSignedZero(value: number, eps = 1e-10): number {
  return Math.abs(value) < eps ? 0 : value;
}

/**
 * Solves A * x = b using Gaussian elimination with partial pivoting.
 * Returns null if the system is singular or numerically rank-deficient.
 */
function solveLinearSystem(
  matrix: readonly (readonly number[])[],
  rhs: readonly number[],
  pivotTolerance = 1e-9
): number[] | null {
  const n = rhs.length;
  if (n === 0 || matrix.length !== n) return null;

  // Compute matrix infinity norm for relative singularity threshold
  let maxNorm = 0;
  const aug: number[][] = new Array(n);
  for (let i = 0; i < n; i++) {
    if (matrix[i].length !== n) return null;
    const row = new Array<number>(n + 1);
    let rowSum = 0;
    for (let j = 0; j < n; j++) {
      const val = matrix[i][j];
      if (!Number.isFinite(val)) return null;
      row[j] = val;
      rowSum += Math.abs(val);
    }
    if (rowSum > maxNorm) maxNorm = rowSum;
    if (!Number.isFinite(rhs[i])) return null;
    row[n] = rhs[i];
    aug[i] = row;
  }

  const threshold = pivotTolerance * Math.max(1, maxNorm);

  // Forward elimination with partial pivoting
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(aug[col][col]);
    for (let row = col + 1; row < n; row++) {
      const candidate = Math.abs(aug[row][col]);
      if (candidate > maxAbs) {
        maxAbs = candidate;
        pivotRow = row;
      }
    }

    if (maxAbs < threshold) {
      return null; // Singular / geometrically unstable
    }

    if (pivotRow !== col) {
      const temp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = temp;
    }

    const pivotVal = aug[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = aug[row][col] / pivotVal;
      if (factor === 0) continue;
      aug[row][col] = 0;
      for (let k = col + 1; k <= n; k++) {
        aug[row][k] -= factor * aug[col][k];
      }
    }
  }

  // Back substitution
  const solution = new Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let sum = aug[row][n];
    for (let k = row + 1; k < n; k++) {
      sum -= aug[row][k] * solution[k];
    }
    const val = sum / aug[row][row];
    if (!Number.isFinite(val)) return null;
    solution[row] = cleanSignedZero(val);
  }

  return solution;
}

function buildErrorResult(
  status: Exclude<SolverStatus, 'solved'>,
  message: string,
  diagnosticDetail: string,
  material: StructuralMaterial,
  crossSectionAreaCm2: number,
  jointCount: number,
  memberCount: number,
  reactionCount: number
): TrussAnalysisResult {
  const determinacyDelta = memberCount + reactionCount - 2 * jointCount;
  const relation =
    determinacyDelta < 0 ? '<' : determinacyDelta > 0 ? '>' : '=';
  return {
    status,
    valid: false,
    message,
    diagnosticDetail,
    jointCount,
    memberCount,
    reactionCount,
    determinacyFormula: `m + r = ${memberCount} + ${reactionCount} = ${
      memberCount + reactionCount
    } ${relation} 2j = ${2 * jointCount}`,
    determinacyDelta,
    material,
    crossSectionAreaCm2,
    reactions: [],
    members: [],
    displacements: [],
    jointChecks: [],
    equilibrium: null,
    metrics: null,
  };
}

/**
 * Computes exact 2D linear-elastic nodal displacements via direct stiffness matrix
 * for a verified statically determinate truss.
 */
function computeLinearElasticDisplacements(
  nodes: readonly TrussNodeDefinition[],
  nodeIndexMap: ReadonlyMap<string, number>,
  memberGeometries: readonly {
    startIdx: number;
    endIdx: number;
    lengthM: number;
    cosTheta: number;
    sinTheta: number;
  }[],
  nodalLoads: readonly {fxKN: number; fyKN: number}[],
  youngsModulusGPa: number,
  crossSectionAreaCm2: number
): NodeDisplacementResult[] {
  const j = nodes.length;
  const totalDofs = 2 * j;

  // Identify constrained DOFs from supports
  const isConstrained = new Array<boolean>(totalDofs).fill(false);
  for (let i = 0; i < j; i++) {
    const support = nodes[i].support;
    if (support === 'pin') {
      isConstrained[2 * i] = true;
      isConstrained[2 * i + 1] = true;
    } else if (support === 'roller-y') {
      isConstrained[2 * i + 1] = true;
    } else if (support === 'roller-x') {
      isConstrained[2 * i] = true;
    }
  }

  const freeDofs: number[] = [];
  const dofToFreeIdx = new Array<number>(totalDofs).fill(-1);
  for (let d = 0; d < totalDofs; d++) {
    if (!isConstrained[d]) {
      dofToFreeIdx[d] = freeDofs.length;
      freeDofs.push(d);
    }
  }

  const nFree = freeDofs.length;
  if (nFree === 0) {
    return nodes.map((node) => ({
      nodeId: node.id,
      uxMm: 0,
      uyMm: 0,
      magnitudeMm: 0,
    }));
  }

  const K: number[][] = Array.from({length: nFree}, () =>
    new Array<number>(nFree).fill(0)
  );
  const P = new Array<number>(nFree).fill(0);

  for (let i = 0; i < j; i++) {
    const fxFree = dofToFreeIdx[2 * i];
    const fyFree = dofToFreeIdx[2 * i + 1];
    if (fxFree !== -1) P[fxFree] = nodalLoads[i].fxKN;
    if (fyFree !== -1) P[fyFree] = nodalLoads[i].fyKN;
  }

  // EA in kN: E_GPa * 1e6 kN/m² * A_cm2 * 1e-4 m² = 100 * E_GPa * A_cm2
  const eaKN = 100 * youngsModulusGPa * crossSectionAreaCm2;

  for (const geom of memberGeometries) {
    const kAxial = eaKN / geom.lengthM; // kN/m
    const c = geom.cosTheta;
    const s = geom.sinTheta;
    const cc = c * c;
    const ss = s * s;
    const cs = c * s;

    const localMatrix = [
      [cc, cs, -cc, -cs],
      [cs, ss, -cs, -ss],
      [-cc, -cs, cc, cs],
      [-cs, -ss, cs, ss],
    ];

    const elementDofs = [
      2 * geom.startIdx,
      2 * geom.startIdx + 1,
      2 * geom.endIdx,
      2 * geom.endIdx + 1,
    ];

    for (let r = 0; r < 4; r++) {
      const gr = dofToFreeIdx[elementDofs[r]];
      if (gr === -1) continue;
      for (let col = 0; col < 4; col++) {
        const gc = dofToFreeIdx[elementDofs[col]];
        if (gc === -1) continue;
        K[gr][gc] += kAxial * localMatrix[r][col];
      }
    }
  }

  const uFreeM = solveLinearSystem(K, P, 1e-10);
  if (!uFreeM) {
    return nodes.map((node) => ({
      nodeId: node.id,
      uxMm: 0,
      uyMm: 0,
      magnitudeMm: 0,
    }));
  }

  return nodes.map((node) => {
    const idx = nodeIndexMap.get(node.id) ?? 0;
    const fxFree = dofToFreeIdx[2 * idx];
    const fyFree = dofToFreeIdx[2 * idx + 1];
    const uxMm = cleanSignedZero(fxFree !== -1 ? uFreeM[fxFree] * 1000 : 0, 1e-9);
    const uyMm = cleanSignedZero(fyFree !== -1 ? uFreeM[fyFree] * 1000 : 0, 1e-9);
    const magnitudeMm = Math.hypot(uxMm, uyMm);
    return {
      nodeId: node.id,
      uxMm,
      uyMm,
      magnitudeMm,
    };
  });
}

/**
 * Core deterministic 2D pin-jointed truss solver.
 * Validates geometry, supports, loads, determinacy (m + r = 2j), and matrix rank;
 * solves exact equilibrium forces, reactions, stresses, safety factors, and elastic deflections.
 */
export function analyzeTrussStructure(
  input: TrussAnalysisInput
): TrussAnalysisResult {
  const material = STRUCTURAL_MATERIALS[input.materialId];
  const fallbackMaterial = STRUCTURAL_MATERIALS.steel;
  const resolvedMaterial = material ?? fallbackMaterial;

  const jointCount = Array.isArray(input.nodes) ? input.nodes.length : 0;
  const memberCount = Array.isArray(input.members) ? input.members.length : 0;
  const reactionCount = Array.isArray(input.nodes)
    ? input.nodes.reduce(
        (sum, n) => sum + getSupportReactionCount(n.support),
        0
      )
    : 0;

  if (
    !material ||
    !isFiniteNumber(material.allowableStressMPa) ||
    material.allowableStressMPa <= 0 ||
    !isFiniteNumber(material.youngsModulusGPa) ||
    material.youngsModulusGPa <= 0 ||
    !isFiniteNumber(material.densityKgPerM3) ||
    material.densityKgPerM3 <= 0
  ) {
    return buildErrorResult(
      'invalid',
      'Invalid or unknown structural material properties.',
      'Choose a supported material with finite positive allowable stress, stiffness, and density.',
      resolvedMaterial,
      0,
      jointCount,
      memberCount,
      reactionCount
    );
  }

  if (
    !isFiniteNumber(input.crossSectionAreaCm2) ||
    input.crossSectionAreaCm2 <= 0 ||
    input.crossSectionAreaCm2 > 10000
  ) {
    return buildErrorResult(
      'invalid',
      'Invalid member cross-sectional area.',
      'Cross-sectional area A must be a finite positive number (in cm²).',
      resolvedMaterial,
      0,
      jointCount,
      memberCount,
      reactionCount
    );
  }

  if (jointCount < 3) {
    return buildErrorResult(
      'invalid',
      'A 2D truss requires at least 3 joints.',
      'Provide at least 3 distinct non-collinear nodes to form a rigid triangular structure.',
      resolvedMaterial,
      input.crossSectionAreaCm2,
      jointCount,
      memberCount,
      reactionCount
    );
  }

  if (memberCount < 1) {
    return buildErrorResult(
      'invalid',
      'Structure has no structural members.',
      'Add pin-jointed members connecting the joints.',
      resolvedMaterial,
      input.crossSectionAreaCm2,
      jointCount,
      memberCount,
      reactionCount
    );
  }

  // Validate nodes & build index map
  const nodeIndexMap = new Map<string, number>();
  for (let i = 0; i < input.nodes.length; i++) {
    const node = input.nodes[i];
    if (!node.id || nodeIndexMap.has(node.id)) {
      return buildErrorResult(
        'invalid',
        `Duplicate or empty node ID "${node.id}".`,
        'Every joint in a truss must have a unique identifier.',
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }
    if (!isFiniteNumber(node.x) || !isFiniteNumber(node.y)) {
      return buildErrorResult(
        'invalid',
        `Non-finite coordinates on node ${node.id}.`,
        'All joint coordinates (x, y) must be finite numbers in meters.',
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }
    nodeIndexMap.set(node.id, i);
  }

  // Validate members & precompute unit direction cosines
  const memberIdSet = new Set<string>();
  const edgePairSet = new Set<string>();
  const memberGeometries: {
    startIdx: number;
    endIdx: number;
    lengthM: number;
    cosTheta: number;
    sinTheta: number;
    angleDeg: number;
  }[] = [];

  for (const member of input.members) {
    if (!member.id || memberIdSet.has(member.id)) {
      return buildErrorResult(
        'invalid',
        `Duplicate or empty member ID "${member.id}".`,
        'Every truss member must have a unique identifier.',
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }
    memberIdSet.add(member.id);

    const startIdx = nodeIndexMap.get(member.startNodeId);
    const endIdx = nodeIndexMap.get(member.endNodeId);
    if (startIdx === undefined || endIdx === undefined) {
      return buildErrorResult(
        'invalid',
        `Member ${member.id} references an unknown joint.`,
        `Check startNodeId (${member.startNodeId}) and endNodeId (${member.endNodeId}).`,
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }
    if (startIdx === endIdx) {
      return buildErrorResult(
        'invalid',
        `Member ${member.id} connects joint ${member.startNodeId} to itself.`,
        'Every member must connect two distinct joints.',
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }

    const pairKey =
      startIdx < endIdx ? `${startIdx}-${endIdx}` : `${endIdx}-${startIdx}`;
    if (edgePairSet.has(pairKey)) {
      return buildErrorResult(
        'invalid',
        `Duplicate member detected between ${member.startNodeId} and ${member.endNodeId}.`,
        'Two identical overlapping members create a redundant duplicate path.',
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }
    edgePairSet.add(pairKey);

    const startNode = input.nodes[startIdx];
    const endNode = input.nodes[endIdx];
    const dx = endNode.x - startNode.x;
    const dy = endNode.y - startNode.y;
    const lengthM = Math.hypot(dx, dy);

    if (!Number.isFinite(lengthM) || lengthM < 1e-6) {
      return buildErrorResult(
        'invalid',
        `Member ${member.id} has zero length.`,
        'Connected joints must occupy distinct coordinates.',
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }

    const cosTheta = dx / lengthM;
    const sinTheta = dy / lengthM;
    const angleDeg = (Math.atan2(Math.abs(dy), Math.abs(dx)) * 180) / Math.PI;
    memberGeometries.push({
      startIdx,
      endIdx,
      lengthM,
      cosTheta,
      sinTheta,
      angleDeg,
    });
  }

  // Validate and accumulate nodal loads
  const nodalLoads: {fxKN: number; fyKN: number}[] = input.nodes.map(() => ({
    fxKN: 0,
    fyKN: 0,
  }));

  for (const load of input.loads) {
    const idx = nodeIndexMap.get(load.nodeId);
    if (idx === undefined) {
      return buildErrorResult(
        'invalid',
        `External load references unknown node "${load.nodeId}".`,
        'Apply loads only to valid joints defined in the truss.',
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }
    if (!isFiniteNumber(load.fxKN) || !isFiniteNumber(load.fyKN)) {
      return buildErrorResult(
        'invalid',
        `Non-finite load value at node ${load.nodeId}.`,
        'Horizontal (Fx) and vertical (Fy) loads must be finite numbers in kN.',
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }
    if (Math.abs(load.fxKN) > 1e6 || Math.abs(load.fyKN) > 1e6) {
      return buildErrorResult(
        'invalid',
        `Load magnitude at node ${load.nodeId} exceeds model bounds.`,
        'Keep applied loads within realistic static limits (≤ 1,000,000 kN).',
        resolvedMaterial,
        input.crossSectionAreaCm2,
        jointCount,
        memberCount,
        reactionCount
      );
    }
    nodalLoads[idx].fxKN += load.fxKN;
    nodalLoads[idx].fyKN += load.fyKN;
  }

  // Check minimum external support restraints
  if (reactionCount < 3) {
    return buildErrorResult(
      'unstable',
      'Externally unstable: insufficient bridge supports.',
      `This 2D structure has only ${reactionCount} support reaction component(s), but at least 3 independent restraints (such as 1 pin + 1 roller) are required to prevent sliding or tipping.`,
      resolvedMaterial,
      input.crossSectionAreaCm2,
      jointCount,
      memberCount,
      reactionCount
    );
  }

  // Check Maxwell's determinacy criterion: m + r vs 2j
  const equationsCount = 2 * jointCount;
  const unknownsCount = memberCount + reactionCount;
  const determinacyDelta = unknownsCount - equationsCount;

  if (determinacyDelta < 0) {
    return buildErrorResult(
      'unstable',
      'Unstable mechanism: missing diagonal bracing.',
      `Static stability requires at least m + r = 2j unknowns to lock every joint. Here m + r = ${unknownsCount} < 2j = ${equationsCount} (short by ${Math.abs(
        determinacyDelta
      )} bar(s)), so the pin-jointed frame can fold sideways instead of safely carrying load.`,
      resolvedMaterial,
      input.crossSectionAreaCm2,
      jointCount,
      memberCount,
      reactionCount
    );
  }

  if (determinacyDelta > 0) {
    return buildErrorResult(
      'indeterminate',
      `Statically indeterminate structure (degree ${determinacyDelta}).`,
      `This truss has ${unknownsCount} unknowns (m + r) but only ${equationsCount} static equilibrium equations (2j). Static equilibrium alone cannot uniquely determine how forces divide among redundant bars—engineers must use compatibility / stiffness methods (FEA).`,
      resolvedMaterial,
      input.crossSectionAreaCm2,
      jointCount,
      memberCount,
      reactionCount
    );
  }

  // Assemble exact 2j x 2j Method-of-Joints equilibrium matrix A * x = -P
  const A: number[][] = Array.from({length: equationsCount}, () =>
    new Array<number>(unknownsCount).fill(0)
  );
  const b = new Array<number>(equationsCount).fill(0);

  // Fill member force columns [0 .. m-1]
  // Convention: +F = tension -> pulls start node toward end node (+c, +s), pulls end node toward start node (-c, -s)
  for (let m = 0; m < memberCount; m++) {
    const {startIdx, endIdx, cosTheta, sinTheta} = memberGeometries[m];
    A[2 * startIdx][m] += cosTheta;
    A[2 * startIdx + 1][m] += sinTheta;
    A[2 * endIdx][m] -= cosTheta;
    A[2 * endIdx + 1][m] -= sinTheta;
  }

  // Fill support reaction columns [m .. m+r-1]
  const reactionMeta: {nodeIdx: number; axis: 'x' | 'y'; col: number}[] = [];
  let rCol = memberCount;
  for (let i = 0; i < jointCount; i++) {
    const support = input.nodes[i].support;
    if (support === 'pin') {
      A[2 * i][rCol] = 1;
      reactionMeta.push({nodeIdx: i, axis: 'x', col: rCol});
      rCol++;
      A[2 * i + 1][rCol] = 1;
      reactionMeta.push({nodeIdx: i, axis: 'y', col: rCol});
      rCol++;
    } else if (support === 'roller-y') {
      A[2 * i + 1][rCol] = 1;
      reactionMeta.push({nodeIdx: i, axis: 'y', col: rCol});
      rCol++;
    } else if (support === 'roller-x') {
      A[2 * i][rCol] = 1;
      reactionMeta.push({nodeIdx: i, axis: 'x', col: rCol});
      rCol++;
    }
  }

  // Right-hand side b = -P
  for (let i = 0; i < jointCount; i++) {
    b[2 * i] = -nodalLoads[i].fxKN;
    b[2 * i + 1] = -nodalLoads[i].fyKN;
  }

  // Use 1e-4 relative pivot threshold to reject near-singular / snap-through flat
  // geometries (real determinate trusses have normalized pivots ~0.20–0.31)
  const x = solveLinearSystem(A, b, 1e-4);
  if (!x) {
    return buildErrorResult(
      'singular',
      'Geometrically unstable or near-singular truss configuration.',
      'Even though m + r = 2j, the equilibrium matrix is singular or severely ill-conditioned. This happens when supports are parallel/concurrent (e.g., all vertical rollers with zero horizontal restraint), bars are nearly collinear, or sub-bays form a folding mechanism.',
      resolvedMaterial,
      input.crossSectionAreaCm2,
      jointCount,
      memberCount,
      reactionCount
    );
  }

  const totalAppliedLoadMagnitudeKN = nodalLoads.reduce(
    (sum, l) => sum + Math.hypot(l.fxKN, l.fyKN),
    0
  );
  const zeroForceThresholdKN = Math.max(
    1e-9,
    1e-7 * totalAppliedLoadMagnitudeKN
  );

  // Extract support reactions per supported node
  const nodeReactionsRaw = input.nodes.map(() => ({rxKN: 0, ryKN: 0}));
  for (const meta of reactionMeta) {
    const val = cleanSignedZero(x[meta.col], Math.min(1e-8, zeroForceThresholdKN));
    if (meta.axis === 'x') {
      nodeReactionsRaw[meta.nodeIdx].rxKN = val;
    } else {
      nodeReactionsRaw[meta.nodeIdx].ryKN = val;
    }
  }

  const reactions: NodeReactionResult[] = input.nodes
    .map((node, idx) => ({
      nodeId: node.id,
      label: node.label,
      support: node.support,
      rxKN: nodeReactionsRaw[idx].rxKN,
      ryKN: nodeReactionsRaw[idx].ryKN,
    }))
    .filter((r) => r.support !== 'none');

  // Extract member forces, stresses, utilization, and safety factors
  const memberResults: MemberForceResult[] = input.members.map((member, m) => {
    const geom = memberGeometries[m];
    const rawForce = x[m];
    const absRawForce = Math.abs(rawForce);

    let state: MemberForceState;
    let axialForceKN: number;
    if (absRawForce <= zeroForceThresholdKN) {
      state = 'zero';
      axialForceKN = 0;
    } else if (rawForce > 0) {
      state = 'tension';
      axialForceKN = rawForce;
    } else {
      state = 'compression';
      axialForceKN = rawForce;
    }

    const absForceKN = Math.abs(axialForceKN);
    // σ (MPa) = (10 · F_kN) / A_cm2
    const stressMPa = cleanSignedZero(
      (10 * axialForceKN) / input.crossSectionAreaCm2,
      1e-12
    );
    const absStressMPa = Math.abs(stressMPa);
    const utilizationRatio = absStressMPa / resolvedMaterial.allowableStressMPa;
    const safetyFactor =
      absStressMPa > 1e-12
        ? resolvedMaterial.allowableStressMPa / absStressMPa
        : null;
    const isOverstressed =
      safetyFactor !== null && safetyFactor < 1.0 - 1e-9;
    const bucklingCaution =
      state === 'compression' && utilizationRatio >= 0.4;

    return {
      id: member.id,
      label: member.label,
      startNodeId: member.startNodeId,
      endNodeId: member.endNodeId,
      role: member.role,
      lengthM: geom.lengthM,
      angleDeg: geom.angleDeg,
      cosTheta: geom.cosTheta,
      sinTheta: geom.sinTheta,
      axialForceKN,
      absForceKN,
      state,
      stressMPa,
      absStressMPa,
      utilizationRatio,
      safetyFactor,
      isOverstressed,
      bucklingCaution,
    };
  });

  // Independent post-solve verification of Joint Equilibrium and Global Equilibrium
  const jointChecks: JointEquilibriumCheck[] = input.nodes.map((node, i) => {
    let sumFx = nodalLoads[i].fxKN + nodeReactionsRaw[i].rxKN;
    let sumFy = nodalLoads[i].fyKN + nodeReactionsRaw[i].ryKN;

    for (let m = 0; m < memberCount; m++) {
      const geom = memberGeometries[m];
      const f = x[m];
      if (geom.startIdx === i) {
        sumFx += f * geom.cosTheta;
        sumFy += f * geom.sinTheta;
      } else if (geom.endIdx === i) {
        sumFx -= f * geom.cosTheta;
        sumFy -= f * geom.sinTheta;
      }
    }

    const residualKN = Math.hypot(sumFx, sumFy);
    return {
      nodeId: node.id,
      sumFxKN: cleanSignedZero(sumFx, 1e-12),
      sumFyKN: cleanSignedZero(sumFy, 1e-12),
      residualKN: cleanSignedZero(residualKN, 1e-12),
    };
  });

  let sumExternalFxKN = 0;
  let sumExternalFyKN = 0;
  let sumReactionFxKN = 0;
  let sumReactionFyKN = 0;
  let netMomentAboutOriginKNm = 0;
  let maxCoordScaleM = 1;

  for (let i = 0; i < jointCount; i++) {
    const node = input.nodes[i];
    const px = nodalLoads[i].fxKN;
    const py = nodalLoads[i].fyKN;
    const rx = nodeReactionsRaw[i].rxKN;
    const ry = nodeReactionsRaw[i].ryKN;
    sumExternalFxKN += px;
    sumExternalFyKN += py;
    sumReactionFxKN += rx;
    sumReactionFyKN += ry;
    netMomentAboutOriginKNm += node.x * (py + ry) - node.y * (px + rx);
    maxCoordScaleM = Math.max(maxCoordScaleM, Math.hypot(node.x, node.y));
  }

  const netFxKN = cleanSignedZero(sumExternalFxKN + sumReactionFxKN, 1e-12);
  const netFyKN = cleanSignedZero(sumExternalFyKN + sumReactionFyKN, 1e-12);
  const cleanedMoment = cleanSignedZero(netMomentAboutOriginKNm, 1e-12);
  const maxJointResidualKN = jointChecks.reduce(
    (max, jc) => Math.max(max, jc.residualKN),
    0
  );

  const forceTolKN = Math.max(
    EQUILIBRIUM_FORCE_TOLERANCE_KN,
    1e-8 * Math.max(1, totalAppliedLoadMagnitudeKN)
  );
  const momentTolKNm = Math.max(
    EQUILIBRIUM_MOMENT_TOLERANCE_KNM,
    1e-7 * Math.max(1, totalAppliedLoadMagnitudeKN * maxCoordScaleM)
  );

  const isEquilibriumVerified =
    Math.abs(netFxKN) <= forceTolKN &&
    Math.abs(netFyKN) <= forceTolKN &&
    Math.abs(cleanedMoment) <= momentTolKNm &&
    maxJointResidualKN <= forceTolKN;

  if (!isEquilibriumVerified) {
    return buildErrorResult(
      'singular',
      'Equilibrium verification failed due to numerical instability.',
      'The computed solution did not satisfy global and joint equilibrium within tolerance, indicating an ill-conditioned or degenerate truss geometry.',
      resolvedMaterial,
      input.crossSectionAreaCm2,
      jointCount,
      memberCount,
      reactionCount
    );
  }

  const equilibrium: GlobalEquilibriumCheck = {
    sumExternalFxKN: cleanSignedZero(sumExternalFxKN),
    sumExternalFyKN: cleanSignedZero(sumExternalFyKN),
    sumReactionFxKN: cleanSignedZero(sumReactionFxKN),
    sumReactionFyKN: cleanSignedZero(sumReactionFyKN),
    netFxKN,
    netFyKN,
    netMomentAboutOriginKNm: cleanedMoment,
    maxJointResidualKN,
    isEquilibriumVerified,
  };

  // Compute exact linear-elastic displacements
  const displacements = computeLinearElasticDisplacements(
    input.nodes,
    nodeIndexMap,
    memberGeometries,
    nodalLoads,
    resolvedMaterial.youngsModulusGPa,
    input.crossSectionAreaCm2
  );

  // Structural performance, mass, cost & safety summary
  const totalMaterialLengthM = memberResults.reduce(
    (sum, m) => sum + m.lengthM,
    0
  );
  const areaM2 = input.crossSectionAreaCm2 * 1e-4;
  const totalVolumeM3 = totalMaterialLengthM * areaM2;
  const totalMassKg = totalVolumeM3 * resolvedMaterial.densityKgPerM3;
  const selfWeightKN = (totalMassKg * GRAVITY_MPS2) / 1000;
  const estimatedMaterialCostUsd =
    totalMassKg * resolvedMaterial.costPerKgUsd;

  const totalAppliedVerticalLoadKN = nodalLoads.reduce(
    (sum, l) => sum + Math.abs(l.fyKN),
    0
  );
  const totalAppliedHorizontalLoadKN = nodalLoads.reduce(
    (sum, l) => sum + Math.abs(l.fxKN),
    0
  );

  let maxTensionKN = 0;
  let maxCompressionKN = 0;
  let maxAbsStressMPa = 0;
  let criticalMemberId: string | null = null;
  let criticalMemberLabel: string | null = null;
  let minSafetyFactor: number | null = null;
  let tensionMemberCount = 0;
  let compressionMemberCount = 0;
  let zeroForceMemberCount = 0;
  let overstressedMemberCount = 0;
  let hasBucklingCaution = false;

  for (const m of memberResults) {
    if (m.state === 'tension') {
      tensionMemberCount++;
      if (m.absForceKN > maxTensionKN) maxTensionKN = m.absForceKN;
    } else if (m.state === 'compression') {
      compressionMemberCount++;
      if (m.absForceKN > maxCompressionKN) maxCompressionKN = m.absForceKN;
    } else {
      zeroForceMemberCount++;
    }

    if (m.absStressMPa > maxAbsStressMPa) {
      maxAbsStressMPa = m.absStressMPa;
      criticalMemberId = m.id;
      criticalMemberLabel = m.label;
    }

    if (
      m.safetyFactor !== null &&
      (minSafetyFactor === null || m.safetyFactor < minSafetyFactor)
    ) {
      minSafetyFactor = m.safetyFactor;
    }

    if (m.isOverstressed) overstressedMemberCount++;
    if (m.bucklingCaution) hasBucklingCaution = true;
  }

  let safetyRating: SafetyRating;
  if (totalAppliedLoadMagnitudeKN <= 1e-9 || minSafetyFactor === null) {
    safetyRating = 'unloaded';
  } else if (minSafetyFactor < 1.0 - 1e-9) {
    safetyRating = 'overstressed';
  } else if (minSafetyFactor < TARGET_SAFETY_FACTOR - 1e-9) {
    safetyRating = 'marginal';
  } else {
    safetyRating = 'safe';
  }

  const maxDeflectionMm = displacements.reduce(
    (max, d) => Math.max(max, d.magnitudeMm),
    0
  );

  // Since axial stress scales linearly with load in a statically determinate truss,
  // axial yield capacity (SF = 1.0) under the current load pattern is P * minSF.
  const estimatedAxialCapacityKN =
    minSafetyFactor !== null && totalAppliedLoadMagnitudeKN > 1e-9
      ? totalAppliedLoadMagnitudeKN * minSafetyFactor
      : null;

  const strengthToWeightRatio =
    estimatedAxialCapacityKN !== null && selfWeightKN > 0
      ? estimatedAxialCapacityKN / selfWeightKN
      : null;

  const loadPerKgKN =
    totalAppliedLoadMagnitudeKN > 1e-9 && totalMassKg > 0
      ? totalAppliedLoadMagnitudeKN / totalMassKg
      : null;

  const metrics: StructuralMetrics = {
    totalMaterialLengthM,
    totalVolumeM3,
    totalMassKg,
    selfWeightKN,
    estimatedMaterialCostUsd,
    totalAppliedVerticalLoadKN,
    totalAppliedHorizontalLoadKN,
    totalAppliedLoadMagnitudeKN,
    maxTensionKN,
    maxCompressionKN,
    maxAbsStressMPa,
    criticalMemberId,
    criticalMemberLabel,
    minSafetyFactor,
    safetyRating,
    maxDeflectionMm,
    estimatedAxialCapacityKN,
    strengthToWeightRatio,
    loadPerKgKN,
    tensionMemberCount,
    compressionMemberCount,
    zeroForceMemberCount,
    overstressedMemberCount,
    hasBucklingCaution,
  };

  let summaryMessage: string;
  if (safetyRating === 'unloaded') {
    summaryMessage =
      'Structure is statically determinate and stable. Add a load to inspect member tension, compression, and safety factor.';
  } else if (safetyRating === 'overstressed') {
    summaryMessage = `Axial stress limit exceeded on ${overstressedMemberCount} member(s) (minimum safety factor ${minSafetyFactor?.toFixed(
      2
    )} < 1.00).`;
  } else if (safetyRating === 'marginal') {
    summaryMessage = `Structure carries the load without exceeding allowable axial stress, but safety factor (${minSafetyFactor?.toFixed(
      2
    )}) is below the 2.00 design target.`;
  } else {
    summaryMessage = `All members stay within allowable axial stress with safety factor ${minSafetyFactor?.toFixed(
      2
    )} (≥ 2.00 target).`;
  }

  return {
    status: 'solved',
    valid: true,
    message: summaryMessage,
    diagnosticDetail: isEquilibriumVerified
      ? 'Global equilibrium (ΣFx = 0, ΣFy = 0, ΣM = 0) and joint equilibrium verified.'
      : 'Warning: numerical equilibrium residual exceeded tolerance.',
    jointCount,
    memberCount,
    reactionCount,
    determinacyFormula: `m + r = ${memberCount} + ${reactionCount} = ${unknownsCount} = 2j = ${equationsCount}`,
    determinacyDelta: 0,
    material: resolvedMaterial,
    crossSectionAreaCm2: input.crossSectionAreaCm2,
    reactions,
    members: memberResults,
    displacements,
    jointChecks,
    equilibrium,
    metrics,
  };
}

/**
 * Helper to analyze a named preset directly with vertical + optional horizontal load
 * applied either at a single deck node or split evenly across all loadable deck nodes.
 */
export type LoadDistributionMode = 'single-node' | 'uniform-deck';

export function buildPresetLoads(
  preset: TrussPresetDefinition,
  options: {
    readonly loadNodeId: string;
    readonly verticalLoadDownKN: number;
    readonly horizontalLoadRightKN?: number;
    readonly distribution?: LoadDistributionMode;
  }
): NodalLoad[] {
  const verticalDown = Math.max(0, options.verticalLoadDownKN);
  const horizontalRight = options.horizontalLoadRightKN ?? 0;
  const distribution = options.distribution ?? 'single-node';

  const loadableNodes = preset.nodes.filter((n) => n.loadable);
  if (distribution === 'uniform-deck' && loadableNodes.length > 0) {
    const perNodeFy = -verticalDown / loadableNodes.length;
    const perNodeFx = horizontalRight / loadableNodes.length;
    return loadableNodes.map((node) => ({
      nodeId: node.id,
      fxKN: perNodeFx,
      fyKN: perNodeFy,
    }));
  }

  const targetNode =
    preset.nodes.find((n) => n.id === options.loadNodeId && n.loadable) ??
    preset.nodes.find((n) => n.id === preset.defaultLoadNodeId) ??
    loadableNodes[0];

  if (!targetNode) return [];

  return [
    {
      nodeId: targetNode.id,
      fxKN: horizontalRight,
      fyKN: -verticalDown,
    },
  ];
}

export function analyzePresetTruss(options: {
  readonly presetId: string;
  readonly materialId: StructuralMaterialId;
  readonly crossSectionAreaCm2: number;
  readonly loadNodeId?: string;
  readonly verticalLoadDownKN: number;
  readonly horizontalLoadRightKN?: number;
  readonly distribution?: LoadDistributionMode;
}): {
  readonly preset: TrussPresetDefinition;
  readonly loads: readonly NodalLoad[];
  readonly result: TrussAnalysisResult;
} {
  const preset = getTrussPresetById(options.presetId);
  const horizontalRight = options.horizontalLoadRightKN ?? 0;

  if (
    !isFiniteNumber(options.verticalLoadDownKN) ||
    options.verticalLoadDownKN < 0 ||
    !isFiniteNumber(horizontalRight)
  ) {
    const material =
      STRUCTURAL_MATERIALS[options.materialId] ?? STRUCTURAL_MATERIALS.steel;
    const reactionCount = preset.nodes.reduce(
      (sum, n) => sum + getSupportReactionCount(n.support),
      0
    );
    return {
      preset,
      loads: [],
      result: buildErrorResult(
        'invalid',
        'Invalid external load magnitude.',
        'Downward vertical load must be a finite number ≥ 0 kN, and horizontal load must be a finite number in kN.',
        material,
        isFiniteNumber(options.crossSectionAreaCm2)
          ? options.crossSectionAreaCm2
          : 0,
        preset.nodes.length,
        preset.members.length,
        reactionCount
      ),
    };
  }

  const loads = buildPresetLoads(preset, {
    loadNodeId: options.loadNodeId ?? preset.defaultLoadNodeId,
    verticalLoadDownKN: options.verticalLoadDownKN,
    horizontalLoadRightKN: horizontalRight,
    distribution: options.distribution ?? 'single-node',
  });
  const result = analyzeTrussStructure({
    nodes: preset.nodes,
    members: preset.members,
    loads,
    materialId: options.materialId,
    crossSectionAreaCm2: options.crossSectionAreaCm2,
  });

  return {preset, loads, result};
}

/**
 * Computes side-by-side comparison metrics for all determinate presets under the
 * exact same total vertical load (applied symmetrically across deck nodes or at center),
 * material, and cross-sectional area so students can evaluate strength, mass, cost, and efficiency.
 */
export interface DesignComparisonRow {
  readonly presetId: string;
  readonly name: string;
  readonly explorerName: string;
  readonly heightM: number;
  readonly memberCount: number;
  readonly totalLengthM: number;
  readonly totalMassKg: number;
  readonly estimatedCostUsd: number;
  readonly maxForceKN: number;
  readonly maxStressMPa: number;
  readonly minSafetyFactor: number | null;
  readonly safetyRating: SafetyRating;
  readonly maxDeflectionMm: number;
  readonly strengthToWeightRatio: number | null;
}

export function compareDeterminatePresets(options: {
  readonly tier: AgeGroupId;
  readonly materialId: StructuralMaterialId;
  readonly crossSectionAreaCm2: number;
  readonly verticalLoadDownKN: number;
  readonly horizontalLoadRightKN?: number;
  readonly distribution?: LoadDistributionMode;
}): DesignComparisonRow[] {
  const presets = getTrussPresetsForTier(options.tier).filter(
    (p) => p.structuralClass === 'determinate'
  );

  return presets
    .map((preset) => {
      const {result} = analyzePresetTruss({
        presetId: preset.id,
        materialId: options.materialId,
        crossSectionAreaCm2: options.crossSectionAreaCm2,
        loadNodeId: preset.defaultLoadNodeId,
        verticalLoadDownKN: options.verticalLoadDownKN,
        horizontalLoadRightKN: options.horizontalLoadRightKN ?? 0,
        distribution: options.distribution ?? 'uniform-deck',
      });
      if (!result.valid || !result.metrics) return null;
      return {
        presetId: preset.id,
        name: preset.name,
        explorerName: preset.explorerName,
        heightM: preset.heightM,
        memberCount: preset.members.length,
        totalLengthM: result.metrics.totalMaterialLengthM,
        totalMassKg: result.metrics.totalMassKg,
        estimatedCostUsd: result.metrics.estimatedMaterialCostUsd,
        maxForceKN: Math.max(
          result.metrics.maxTensionKN,
          result.metrics.maxCompressionKN
        ),
        maxStressMPa: result.metrics.maxAbsStressMPa,
        minSafetyFactor: result.metrics.minSafetyFactor,
        safetyRating: result.metrics.safetyRating,
        maxDeflectionMm: result.metrics.maxDeflectionMm,
        strengthToWeightRatio: result.metrics.strengthToWeightRatio,
      };
    })
    .filter((row): row is DesignComparisonRow => row !== null);
}
