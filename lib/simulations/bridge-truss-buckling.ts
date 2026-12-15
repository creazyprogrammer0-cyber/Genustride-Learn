/**
 * Genustride Learn — Euler Buckling & Compression Member Stability Engine
 *
 * Pure TypeScript structural mechanics extension for Innovator (14–16) students
 * inside the Bridge & Truss Design Explorer. Zero React or DOM dependencies.
 *
 * Core Formulation (Internal SI Units: m, m², m⁴, Pa, N):
 *   P_cr = (π² · E · I_min) / (K · L)²
 *   r_min = sqrt(I_min / A)
 *   L_e   = K · L
 *   λ     = L_e / r_min
 *   σ_cr  = P_cr / A = (π² · E) / λ²
 *
 * Applicability Criteria (Slenderness & Material Proportional Limit):
 *   λ_y = π · sqrt(E / σ_y)            (ideal elastic yield threshold: σ_cr = σ_y)
 *   C_c = sqrt(2 · π² · E / σ_y)       (classical proportional-limit transition: σ_cr = 0.5 · σ_y)
 *
 *   - λ >= C_c           : Slender elastic column — Euler formula within elastic domain.
 *   - λ_y <= λ < C_c     : Intermediate inelastic zone — Euler overpredicts capacity; NOT reliable for design.
 *   - λ < λ_y            : Short / stocky column — σ_cr > σ_y; Euler formula is physically invalid (yielding governs).
 *
 * Strictly Educational Scope (NOT a complete building-code column design check):
 *   Assumes straight, initially perfect, linearly elastic prismatic bars under
 *   purely centered axial compression with idealized end restraints (K = 1.0 pinned–pinned).
 *   Excludes initial imperfections, load eccentricity, residual stresses, local plate
 *   buckling, torsional/lateral-torsional buckling, and joint/connection flexibility.
 */

import {
  STRUCTURAL_MATERIALS,
  TARGET_SAFETY_FACTOR,
  type StructuralMaterialId,
} from '@/lib/simulations/bridge-truss-engineering';

export type CrossSectionShapeId =
  | 'solid-square'
  | 'solid-rectangle'
  | 'solid-circle';

export type CrossSectionInput =
  | {
      readonly shape: 'solid-square';
      readonly sideMm: number;
    }
  | {
      readonly shape: 'solid-rectangle';
      readonly widthMm: number;
      readonly depthMm: number;
    }
  | {
      readonly shape: 'solid-circle';
      readonly diameterMm: number;
    };

export interface CrossSectionProperties {
  readonly valid: boolean;
  readonly shape: CrossSectionShapeId;
  readonly label: string;
  readonly dimensionSummary: string;
  /** Cross-sectional area in m² (exact SI) */
  readonly areaM2: number;
  /** Cross-sectional area in cm² */
  readonly areaCm2: number;
  /** Cross-sectional area in mm² */
  readonly areaMm2: number;
  /** Weak-axis (minimum) second moment of area in m⁴ (governs buckling) */
  readonly iMinM4: number;
  /** Strong-axis (maximum) second moment of area in m⁴ */
  readonly iMaxM4: number;
  /** Weak-axis second moment of area in cm⁴ */
  readonly iMinCm4: number;
  /** Strong-axis second moment of area in cm⁴ */
  readonly iMaxCm4: number;
  /** Weak-axis second moment of area in mm⁴ */
  readonly iMinMm4: number;
  /** Strong-axis second moment of area in mm⁴ */
  readonly iMaxMm4: number;
  /** Weak-axis (minimum) radius of gyration in m */
  readonly rMinM: number;
  /** Strong-axis (maximum) radius of gyration in m */
  readonly rMaxM: number;
  /** Weak-axis radius of gyration in mm */
  readonly rMinMm: number;
  /** Strong-axis radius of gyration in mm */
  readonly rMaxMm: number;
  /** Indicates whether weak-axis controls or both principal axes are identical */
  readonly governingAxis: 'weak-axis' | 'symmetric';
  /** Human-readable explanation of governing bending axis */
  readonly axisNote: string;
  readonly errorMessage?: string;
}

export interface BucklingMaterialSpec {
  readonly id: StructuralMaterialId;
  readonly name: string;
  readonly shortName: string;
  readonly youngsModulusGPa: number;
  readonly allowableStressMPa: number;
  /** Compressive yield / crushing strength σ_y in MPa */
  readonly yieldStrengthMPa: number;
  /** Elastic proportional limit σ_p = 0.5 · σ_y in MPa used for Euler applicability bound */
  readonly proportionalLimitMPa: number;
  /** Ideal elastic yield slenderness λ_y = π · sqrt(E / σ_y) */
  readonly yieldSlendernessLambdaY: number;
  /** Classical Euler elastic transition slenderness C_c = sqrt(2π²E / σ_y) */
  readonly elasticTransitionSlendernessCc: number;
  readonly sourceNote: string;
}

export type EulerApplicabilityStatus =
  | 'elastic-euler-valid'
  | 'inelastic-transition-warning'
  | 'short-column-euler-invalid';

export type BucklingCompressionState = 'compression' | 'tension' | 'zero';

export type AxialStressFailureStatus =
  | 'unloaded'
  | 'within-allowable'
  | 'exceeds-allowable';

export type MaterialYieldStatus = 'unloaded' | 'below-yield' | 'exceeds-yield';

export type ElasticBucklingCheckStatus =
  | 'not-in-compression'
  | 'euler-not-applicable-short'
  | 'euler-unreliable-inelastic'
  | 'buckling-predicted'
  | 'low-buckling-margin'
  | 'elastic-euler-within-margin';

export type CombinedStabilityVerdict =
  | 'invalid'
  | 'not-applicable-tension'
  | 'not-applicable-unloaded'
  | 'fails-material-yield'
  | 'fails-both-stress-and-buckling'
  | 'fails-elastic-buckling'
  | 'fails-allowable-stress'
  | 'unverified-inelastic-buckling'
  | 'low-margin'
  | 'within-idealized-limits';

export interface EulerBucklingInput {
  /** Signed axial force in kN (+ tension, - compression, 0 zero-force) */
  readonly axialForceKN: number;
  /** Unsupported member length L in meters */
  readonly lengthM: number;
  /** Material identifier from STRUCTURAL_MATERIALS */
  readonly materialId: StructuralMaterialId;
  /** Explicit cross-section geometry with physical dimensions in mm */
  readonly section: CrossSectionInput;
  /**
   * Effective length factor K. Defaults to 1.0 (pinned–pinned) for idealized
   * pin-jointed truss members.
   */
  readonly effectiveLengthFactorK?: number;
  /** Optional custom material overrides for parametric verification/testing */
  readonly customMaterialOverride?: {
    readonly youngsModulusGPa: number;
    readonly yieldStrengthMPa: number;
    readonly allowableStressMPa: number;
  };
}

export interface EulerBucklingResult {
  readonly valid: boolean;
  readonly status: 'evaluated' | 'invalid';
  readonly message: string;
  readonly diagnosticDetail: string;
  readonly compressionState: BucklingCompressionState;
  readonly material: BucklingMaterialSpec;
  readonly section: CrossSectionProperties | null;
  /** Pinned-pinned default K = 1.0 */
  readonly effectiveLengthFactorK: number;
  readonly boundaryConditionLabel: string;
  readonly unsupportedLengthM: number;
  readonly effectiveLengthM: number;
  /** Slenderness ratio KL / r_min about governing weak axis */
  readonly slendernessRatio: number;
  /** Slenderness ratio KL / r_max about strong axis (reported for rectangular comparison) */
  readonly strongAxisSlendernessRatio: number;
  /** Theoretical Euler critical load about governing weak axis in kN */
  readonly theoreticalEulerLoadKN: number;
  /** Theoretical Euler critical load about strong axis in kN */
  readonly theoreticalStrongAxisEulerLoadKN: number;
  /** Theoretical Euler critical stress σ_cr = P_cr / A in MPa */
  readonly theoreticalEulerStressMPa: number;
  /**
   * Reliable Euler buckling capacity in kN ONLY when applicability === 'elastic-euler-valid'.
   * Null when Euler assumptions are violated (short or intermediate column) so callers
   * never present an invalid Euler load as a safe design capacity.
   */
  readonly reliableBucklingCapacityKN: number | null;
  readonly applicability: EulerApplicabilityStatus;
  readonly isEulerReliableCapacity: boolean;
  readonly applicabilityHeadline: string;
  readonly applicabilityWarning: string;
  /** Magnitude of applied axial compression in kN (0 for tension or zero-force) */
  readonly appliedCompressionKN: number;
  /** Signed axial force in kN */
  readonly signedAxialForceKN: number;
  /** Axial compressive stress |P| / A for this section in MPa (0 if not in compression) */
  readonly appliedCompressiveStressMPa: number;
  /** Ratio P_comp / P_cr ONLY when in compression AND Euler is applicable; otherwise null */
  readonly bucklingUtilizationRatio: number | null;
  /** Ratio P_cr / P_comp ONLY when in compression AND Euler is applicable; otherwise null */
  readonly bucklingSafetyFactor: number | null;
  /** Unfiltered theoretical ratio P_cr / P_comp when in compression (for educational contrast only) */
  readonly theoreticalBucklingSafetyFactor: number | null;
  /** Ratio σ_allow / σ_comp when in compression */
  readonly axialStressSafetyFactor: number | null;
  /** Ratio σ_y / σ_comp when in compression */
  readonly yieldSafetyFactor: number | null;
  /** Explicit separation of failure modes (never conflates axial stress with buckling) */
  readonly failureAssessment: {
    readonly axialStressStatus: AxialStressFailureStatus;
    readonly materialYieldStatus: MaterialYieldStatus;
    readonly elasticBucklingStatus: ElasticBucklingCheckStatus;
    readonly passesAxialStressButFailsBuckling: boolean;
    readonly overallVerdict: CombinedStabilityVerdict;
    readonly verdictHeadline: string;
    readonly verdictSummary: string;
    readonly unverifiedFailureModes: readonly string[];
  };
}

export interface EqualAreaSectionComparisonRow {
  readonly id: string;
  readonly label: string;
  readonly shape: CrossSectionShapeId;
  readonly dimensionSummary: string;
  readonly areaCm2: number;
  readonly iMinCm4: number;
  readonly iMaxCm4: number;
  readonly rMinMm: number;
  readonly slendernessRatio: number;
  readonly theoreticalEulerLoadKN: number;
  readonly reliableBucklingCapacityKN: number | null;
  readonly relativeCapacityPercent: number;
  readonly applicability: EulerApplicabilityStatus;
  readonly bucklingSafetyFactor: number | null;
  readonly overallVerdict: CombinedStabilityVerdict;
}

export const DEFAULT_PINNED_EFFECTIVE_LENGTH_K = 1.0;
export const MIN_SECTION_DIMENSION_MM = 5;
export const MAX_SECTION_DIMENSION_MM = 500;
export const MIN_UNSUPPORTED_LENGTH_M = 0.2;
export const MAX_UNSUPPORTED_LENGTH_M = 30;

export const EULER_BUCKLING_ASSUMPTIONS: readonly string[] = [
  'Ideal linear-elastic column behavior (Hooke’s law holds with constant Young’s modulus E up to buckling).',
  'Member is initially perfectly straight, prismatic, and homogeneous along its full unsupported length L.',
  'Compressive axial load is applied concentrically along the exact centroidal axis (zero load eccentricity).',
  'Idealized pin-jointed end restraints (K = 1.0, free to rotate at both ends, zero end translation) match the idealized pin-jointed truss model.',
  'Euler’s formula applies only to sufficiently slender columns where critical stress stays below the material’s elastic proportional limit (λ ≥ C_c, σ_cr ≤ 0.5·σ_y).',
  'Initial crookedness, fabrication imperfections, and rolling/welding residual stresses are excluded.',
  'Local plate/wall buckling (relevant to thin-walled hollow tubes or I-sections) is not modeled; all profiles here are solid sections.',
  'Gusset plate stiffness, bolt/weld connection flexibility, and out-of-plane bracing details are excluded — this educational check is NOT a complete real-world building-code column design.',
];

const ALWAYS_UNVERIFIED_MODES: readonly string[] = [
  'Geometric imperfections (initial out-of-straightness) and accidental load eccentricity',
  'Residual stresses from rolling, milling, or welding',
  'Local plate/wall buckling and torsional buckling (solid prismatic idealization only)',
  'Connection, gusset-plate, and joint flexibility or fastener failure',
];

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function buildBucklingMaterialSpec(
  id: StructuralMaterialId,
  yieldStrengthMPa: number,
  sourceNote: string
): BucklingMaterialSpec {
  const base = STRUCTURAL_MATERIALS[id];
  const eMPa = base.youngsModulusGPa * 1000;
  const proportionalLimitMPa = 0.5 * yieldStrengthMPa;
  const yieldSlendernessLambdaY = Math.PI * Math.sqrt(eMPa / yieldStrengthMPa);
  const elasticTransitionSlendernessCc = Math.sqrt(
    (2 * Math.PI * Math.PI * eMPa) / yieldStrengthMPa
  );
  return {
    id,
    name: base.name,
    shortName: base.shortName,
    youngsModulusGPa: base.youngsModulusGPa,
    allowableStressMPa: base.allowableStressMPa,
    yieldStrengthMPa,
    proportionalLimitMPa,
    yieldSlendernessLambdaY,
    elasticTransitionSlendernessCc,
    sourceNote,
  };
}

/**
 * Representative compressive yield / crushing strengths paired with the existing
 * STRUCTURAL_MATERIALS Young's moduli and ASD allowable stresses.
 */
export const BUCKLING_MATERIAL_SPECS: Readonly<
  Record<StructuralMaterialId, BucklingMaterialSpec>
> = {
  timber: buildBucklingMaterialSpec(
    'timber',
    30,
    'Representative Glulam compressive crushing limit σ_y ≈ 30 MPa (E = 11 GPa, σ_allow = 20 MPa).'
  ),
  aluminum: buildBucklingMaterialSpec(
    'aluminum',
    240,
    'Representative 6061-T6 compressive yield strength σ_y ≈ 240 MPa (E = 69 GPa, σ_allow = 85 MPa).'
  ),
  steel: buildBucklingMaterialSpec(
    'steel',
    250,
    'Standard ASTM A36 structural steel yield strength σ_y = 250 MPa (E = 200 GPa, σ_allow = 140 MPa).'
  ),
};

/**
 * Computes exact cross-sectional area A, principal second moments of area (I_min, I_max),
 * and radii of gyration (r_min, r_max) directly from physical cross-section dimensions.
 * Never infers moment of inertia from cross-sectional area alone.
 */
export function computeCrossSectionProperties(
  input: CrossSectionInput
): CrossSectionProperties {
  const makeInvalid = (
    shape: CrossSectionShapeId,
    label: string,
    errorMessage: string
  ): CrossSectionProperties => ({
    valid: false,
    shape,
    label,
    dimensionSummary: 'Invalid dimensions',
    areaM2: 0,
    areaCm2: 0,
    areaMm2: 0,
    iMinM4: 0,
    iMaxM4: 0,
    iMinCm4: 0,
    iMaxCm4: 0,
    iMinMm4: 0,
    iMaxMm4: 0,
    rMinM: 0,
    rMaxM: 0,
    rMinMm: 0,
    rMaxMm: 0,
    governingAxis: 'symmetric',
    axisNote: errorMessage,
    errorMessage,
  });

  if (input.shape === 'solid-square') {
    if (
      !isFiniteNumber(input.sideMm) ||
      input.sideMm <= 0 ||
      input.sideMm > 2000
    ) {
      return makeInvalid(
        'solid-square',
        'Solid Square',
        'Square side dimension b must be a finite positive number (≤ 2000 mm).'
      );
    }
    const bM = input.sideMm / 1000;
    const areaM2 = bM * bM;
    const iM4 = (bM * bM * bM * bM) / 12;
    const rM = Math.sqrt(iM4 / areaM2); // exact b / sqrt(12)

    return {
      valid: true,
      shape: 'solid-square',
      label: 'Solid Square',
      dimensionSummary: `${input.sideMm.toFixed(1)} × ${input.sideMm.toFixed(1)} mm`,
      areaM2,
      areaCm2: areaM2 * 1e4,
      areaMm2: areaM2 * 1e6,
      iMinM4: iM4,
      iMaxM4: iM4,
      iMinCm4: iM4 * 1e8,
      iMaxCm4: iM4 * 1e8,
      iMinMm4: iM4 * 1e12,
      iMaxMm4: iM4 * 1e12,
      rMinM: rM,
      rMaxM: rM,
      rMinMm: rM * 1000,
      rMaxMm: rM * 1000,
      governingAxis: 'symmetric',
      axisNote: 'Doubly symmetric (I_x = I_y = b⁴/12): equal buckling stiffness about both principal axes.',
    };
  }

  if (input.shape === 'solid-rectangle') {
    if (
      !isFiniteNumber(input.widthMm) ||
      input.widthMm <= 0 ||
      input.widthMm > 2000 ||
      !isFiniteNumber(input.depthMm) ||
      input.depthMm <= 0 ||
      input.depthMm > 2000
    ) {
      return makeInvalid(
        'solid-rectangle',
        'Solid Rectangular',
        'Rectangular width b and depth h must both be finite positive numbers (≤ 2000 mm).'
      );
    }
    const bM = input.widthMm / 1000;
    const hM = input.depthMm / 1000;
    const areaM2 = bM * hM;
    const iAboutWidthAxis = (bM * hM * hM * hM) / 12;
    const iAboutDepthAxis = (hM * bM * bM * bM) / 12;
    const iMinM4 = Math.min(iAboutWidthAxis, iAboutDepthAxis);
    const iMaxM4 = Math.max(iAboutWidthAxis, iAboutDepthAxis);
    const rMinM = Math.sqrt(iMinM4 / areaM2);
    const rMaxM = Math.sqrt(iMaxM4 / areaM2);
    const isEffectivelySquare = Math.abs(input.widthMm - input.depthMm) < 1e-6;
    const minDimMm = Math.min(input.widthMm, input.depthMm);
    const maxDimMm = Math.max(input.widthMm, input.depthMm);

    return {
      valid: true,
      shape: 'solid-rectangle',
      label: 'Solid Rectangular',
      dimensionSummary: `${input.widthMm.toFixed(1)} × ${input.depthMm.toFixed(1)} mm`,
      areaM2,
      areaCm2: areaM2 * 1e4,
      areaMm2: areaM2 * 1e6,
      iMinM4,
      iMaxM4,
      iMinCm4: iMinM4 * 1e8,
      iMaxCm4: iMaxM4 * 1e8,
      iMinMm4: iMinM4 * 1e12,
      iMaxMm4: iMaxM4 * 1e12,
      rMinM,
      rMaxM,
      rMinMm: rMinM * 1000,
      rMaxMm: rMaxM * 1000,
      governingAxis: isEffectivelySquare ? 'symmetric' : 'weak-axis',
      axisNote: isEffectivelySquare
        ? 'Width equals depth (I_min = I_max): behaves identically to a square section.'
        : `Unbraced buckling governs about the WEAK axis (I_min = h·b³/12 using thinner ${minDimMm.toFixed(
            1
          )} mm face vs. strong axis ${(iMaxM4 / iMinM4).toFixed(2)}× stiffer along ${maxDimMm.toFixed(
            1
          )} mm depth).`,
    };
  }

  if (input.shape === 'solid-circle') {
    if (
      !isFiniteNumber(input.diameterMm) ||
      input.diameterMm <= 0 ||
      input.diameterMm > 2000
    ) {
      return makeInvalid(
        'solid-circle',
        'Solid Circular',
        'Circular diameter d must be a finite positive number (≤ 2000 mm).'
      );
    }
    const dM = input.diameterMm / 1000;
    const areaM2 = (Math.PI * dM * dM) / 4;
    const iM4 = (Math.PI * dM * dM * dM * dM) / 64;
    const rM = Math.sqrt(iM4 / areaM2); // exact d / 4

    return {
      valid: true,
      shape: 'solid-circle',
      label: 'Solid Circular',
      dimensionSummary: `Ø ${input.diameterMm.toFixed(1)} mm`,
      areaM2,
      areaCm2: areaM2 * 1e4,
      areaMm2: areaM2 * 1e6,
      iMinM4: iM4,
      iMaxM4: iM4,
      iMinCm4: iM4 * 1e8,
      iMaxCm4: iM4 * 1e8,
      iMinMm4: iM4 * 1e12,
      iMaxMm4: iM4 * 1e12,
      rMinM: rM,
      rMaxM: rM,
      rMinMm: rM * 1000,
      rMaxMm: rM * 1000,
      governingAxis: 'symmetric',
      axisNote: 'Axisymmetric (I = πd⁴/64, r = d/4): identical buckling resistance in every radial direction.',
    };
  }

  return makeInvalid(
    'solid-square',
    'Unknown Section',
    'Unsupported cross-section shape.'
  );
}

/**
 * Generates exact physical dimensions (in mm) for a given shape that achieve
 * a target cross-sectional area (cm²). The returned dimensions are always passed
 * into computeCrossSectionProperties so I and r are derived strictly from geometry.
 */
export function createSectionDimensionsForArea(
  shape: CrossSectionShapeId,
  targetAreaCm2: number,
  rectangleAspectRatio = 2.0
): CrossSectionInput {
  const safeAreaMm2 = Math.max(1, targetAreaCm2) * 100;
  if (shape === 'solid-square') {
    const sideMm = Math.sqrt(safeAreaMm2);
    return {shape: 'solid-square', sideMm};
  }
  if (shape === 'solid-rectangle') {
    const ratio = Math.max(1, rectangleAspectRatio);
    const widthMm = Math.sqrt(safeAreaMm2 / ratio);
    const depthMm = widthMm * ratio;
    return {shape: 'solid-rectangle', widthMm, depthMm};
  }
  const diameterMm = Math.sqrt((4 * safeAreaMm2) / Math.PI);
  return {shape: 'solid-circle', diameterMm};
}

function getBoundaryConditionLabel(k: number): string {
  if (Math.abs(k - 1.0) < 1e-6) {
    return 'Pinned–Pinned (K = 1.00, idealized truss joints)';
  }
  if (Math.abs(k - 0.5) < 1e-6) {
    return 'Fixed–Fixed (K = 0.50, idealized)';
  }
  if (Math.abs(k - 0.7) < 1e-6) {
    return 'Fixed–Pinned (K = 0.70, idealized)';
  }
  if (Math.abs(k - 2.0) < 1e-6) {
    return 'Fixed–Free Cantilever (K = 2.00, idealized)';
  }
  return `Custom Effective Length Factor (K = ${k.toFixed(2)})`;
}

function buildInvalidBucklingResult(
  material: BucklingMaterialSpec,
  message: string,
  diagnosticDetail: string,
  section: CrossSectionProperties | null = null
): EulerBucklingResult {
  return {
    valid: false,
    status: 'invalid',
    message,
    diagnosticDetail,
    compressionState: 'zero',
    material,
    section,
    effectiveLengthFactorK: DEFAULT_PINNED_EFFECTIVE_LENGTH_K,
    boundaryConditionLabel: getBoundaryConditionLabel(
      DEFAULT_PINNED_EFFECTIVE_LENGTH_K
    ),
    unsupportedLengthM: 0,
    effectiveLengthM: 0,
    slendernessRatio: 0,
    strongAxisSlendernessRatio: 0,
    theoreticalEulerLoadKN: 0,
    theoreticalStrongAxisEulerLoadKN: 0,
    theoreticalEulerStressMPa: 0,
    reliableBucklingCapacityKN: null,
    applicability: 'short-column-euler-invalid',
    isEulerReliableCapacity: false,
    applicabilityHeadline: 'Invalid Buckling Input',
    applicabilityWarning: diagnosticDetail,
    appliedCompressionKN: 0,
    signedAxialForceKN: 0,
    appliedCompressiveStressMPa: 0,
    bucklingUtilizationRatio: null,
    bucklingSafetyFactor: null,
    theoreticalBucklingSafetyFactor: null,
    axialStressSafetyFactor: null,
    yieldSafetyFactor: null,
    failureAssessment: {
      axialStressStatus: 'unloaded',
      materialYieldStatus: 'unloaded',
      elasticBucklingStatus: 'not-in-compression',
      passesAxialStressButFailsBuckling: false,
      overallVerdict: 'invalid',
      verdictHeadline: message,
      verdictSummary: diagnosticDetail,
      unverifiedFailureModes: ALWAYS_UNVERIFIED_MODES,
    },
  };
}

/**
 * Evaluates Euler elastic buckling stability for a single structural member
 * using pure SI units internally and explicit applicability & failure-mode checks.
 */
export function analyzeEulerBuckling(
  input: EulerBucklingInput
): EulerBucklingResult {
  const baseSpec = BUCKLING_MATERIAL_SPECS[input.materialId];
  const fallbackSpec = BUCKLING_MATERIAL_SPECS.steel;

  let resolvedMaterial: BucklingMaterialSpec = baseSpec ?? fallbackSpec;

  if (!baseSpec) {
    return buildInvalidBucklingResult(
      fallbackSpec,
      'Unknown structural material for Euler buckling.',
      'Select a supported structural material (Timber, Aluminum, or Steel).'
    );
  }

  if (input.customMaterialOverride) {
    const {youngsModulusGPa, yieldStrengthMPa, allowableStressMPa} =
      input.customMaterialOverride;
    if (
      !isFiniteNumber(youngsModulusGPa) ||
      youngsModulusGPa <= 0 ||
      !isFiniteNumber(yieldStrengthMPa) ||
      yieldStrengthMPa <= 0 ||
      !isFiniteNumber(allowableStressMPa) ||
      allowableStressMPa <= 0
    ) {
      return buildInvalidBucklingResult(
        baseSpec,
        'Invalid custom material stiffness or strength.',
        'Young’s modulus E, yield strength σ_y, and allowable stress σ_allow must all be finite positive numbers.'
      );
    }
    const eMPa = youngsModulusGPa * 1000;
    resolvedMaterial = {
      ...baseSpec,
      youngsModulusGPa,
      yieldStrengthMPa,
      allowableStressMPa,
      proportionalLimitMPa: 0.5 * yieldStrengthMPa,
      yieldSlendernessLambdaY: Math.PI * Math.sqrt(eMPa / yieldStrengthMPa),
      elasticTransitionSlendernessCc: Math.sqrt(
        (2 * Math.PI * Math.PI * eMPa) / yieldStrengthMPa
      ),
    };
  }

  if (!isFiniteNumber(input.axialForceKN)) {
    return buildInvalidBucklingResult(
      resolvedMaterial,
      'Invalid axial force value.',
      'Member axial force must be a finite number in kN.'
    );
  }

  if (
    !isFiniteNumber(input.lengthM) ||
    input.lengthM <= 0 ||
    input.lengthM > 1000
  ) {
    return buildInvalidBucklingResult(
      resolvedMaterial,
      'Invalid unsupported member length.',
      'Unsupported length L must be a finite positive number in meters.'
    );
  }

  const kFactor =
    input.effectiveLengthFactorK ?? DEFAULT_PINNED_EFFECTIVE_LENGTH_K;
  if (!isFiniteNumber(kFactor) || kFactor <= 0 || kFactor > 4) {
    return buildInvalidBucklingResult(
      resolvedMaterial,
      'Invalid effective length factor K.',
      'Effective length factor K must be a finite positive number (e.g., K = 1.0 for pinned–pinned truss members).'
    );
  }

  const section = computeCrossSectionProperties(input.section);
  if (!section.valid) {
    return buildInvalidBucklingResult(
      resolvedMaterial,
      'Invalid cross-section dimensions.',
      section.errorMessage ?? 'Provide finite positive cross-section dimensions in mm.',
      section
    );
  }

  // Exact SI calculations
  const ePa = resolvedMaterial.youngsModulusGPa * 1e9;
  const effectiveLengthM = kFactor * input.lengthM;
  const slendernessRatio = effectiveLengthM / section.rMinM;
  const strongAxisSlendernessRatio = effectiveLengthM / section.rMaxM;

  // P_cr = (π² · E · I) / (K · L)² [Newtons -> kN]
  const theoreticalEulerLoadN =
    (Math.PI * Math.PI * ePa * section.iMinM4) /
    (effectiveLengthM * effectiveLengthM);
  const theoreticalStrongAxisEulerLoadN =
    (Math.PI * Math.PI * ePa * section.iMaxM4) /
    (effectiveLengthM * effectiveLengthM);

  const theoreticalEulerLoadKN = theoreticalEulerLoadN / 1000;
  const theoreticalStrongAxisEulerLoadKN =
    theoreticalStrongAxisEulerLoadN / 1000;
  const theoreticalEulerStressMPa =
    (theoreticalEulerLoadN / section.areaM2) * 1e-6;

  // Determine Euler applicability from slenderness & material proportional/yield limits
  let applicability: EulerApplicabilityStatus;
  let isEulerReliableCapacity: boolean;
  let applicabilityHeadline: string;
  let applicabilityWarning: string;

  if (slendernessRatio >= resolvedMaterial.elasticTransitionSlendernessCc) {
    applicability = 'elastic-euler-valid';
    isEulerReliableCapacity = true;
    applicabilityHeadline = 'Elastic Euler Regime (Slender Column)';
    applicabilityWarning = `Slenderness λ = ${slendernessRatio.toFixed(
      1
    )} ≥ C_c = ${resolvedMaterial.elasticTransitionSlendernessCc.toFixed(
      1
    )} (σ_cr = ${theoreticalEulerStressMPa.toFixed(
      1
    )} MPa ≤ proportional limit ${resolvedMaterial.proportionalLimitMPa.toFixed(
      0
    )} MPa). Idealized elastic Euler theory applies, though real design still requires imperfection checks.`;
  } else if (slendernessRatio >= resolvedMaterial.yieldSlendernessLambdaY) {
    applicability = 'inelastic-transition-warning';
    isEulerReliableCapacity = false;
    applicabilityHeadline =
      'Intermediate Inelastic Zone — Euler Formula Overpredicts Capacity';
    applicabilityWarning = `Slenderness λ = ${slendernessRatio.toFixed(
      1
    )} falls between λ_y (${resolvedMaterial.yieldSlendernessLambdaY.toFixed(
      1
    )}) and C_c (${resolvedMaterial.elasticTransitionSlendernessCc.toFixed(
      1
    )}). Because σ_cr (${theoreticalEulerStressMPa.toFixed(
      1
    )} MPa) exceeds the proportional limit (${resolvedMaterial.proportionalLimitMPa.toFixed(
      0
    )} MPa), partial yielding softens the bar before Euler’s P_cr is reached. Do NOT treat Euler P_cr as a reliable design capacity.`;
  } else {
    applicability = 'short-column-euler-invalid';
    isEulerReliableCapacity = false;
    applicabilityHeadline =
      'Short / Stocky Column — Euler Formula Not Applicable';
    applicabilityWarning = `Slenderness λ = ${slendernessRatio.toFixed(
      1
    )} < λ_y = ${resolvedMaterial.yieldSlendernessLambdaY.toFixed(
      1
    )}. Euler’s formula predicts σ_cr = ${theoreticalEulerStressMPa.toFixed(
      1
    )} MPa > yield strength σ_y (${resolvedMaterial.yieldStrengthMPa} MPa), which is physically impossible. Material compressive yielding/crushing governs instead of elastic Euler buckling.`;
  }

  const reliableBucklingCapacityKN = isEulerReliableCapacity
    ? theoreticalEulerLoadKN
    : null;

  // Classify axial loading state (+ tension, - compression, 0 unloaded)
  const FORCE_EPS_KN = 1e-9;
  const compressionState: BucklingCompressionState =
    input.axialForceKN < -FORCE_EPS_KN
      ? 'compression'
      : input.axialForceKN > FORCE_EPS_KN
        ? 'tension'
        : 'zero';

  const appliedCompressionKN =
    compressionState === 'compression' ? Math.abs(input.axialForceKN) : 0;
  const appliedCompressiveStressMPa =
    compressionState === 'compression'
      ? ((appliedCompressionKN * 1000) / section.areaM2) * 1e-6
      : 0;

  // Non-compressive members: buckling does not apply under current load
  if (compressionState !== 'compression') {
    const isTension = compressionState === 'tension';
    return {
      valid: true,
      status: 'evaluated',
      message: isTension
        ? 'Member is in tension — Euler column buckling does not occur under tensile loads.'
        : 'Member carries zero axial load — no compressive buckling demand.',
      diagnosticDetail: isTension
        ? `Tensile force (+${input.axialForceKN.toFixed(
            2
          )} kN) pulls this bar straight rather than destabilizing it sideways. Section slenderness (λ = ${slendernessRatio.toFixed(
            1
          )}) is reported for reference in case load reversal ever puts it in compression.`
        : 'Zero-force member under the current load placement. Move the deck load or select a blue compression bar to inspect active buckling resistance.',
      compressionState,
      material: resolvedMaterial,
      section,
      effectiveLengthFactorK: kFactor,
      boundaryConditionLabel: getBoundaryConditionLabel(kFactor),
      unsupportedLengthM: input.lengthM,
      effectiveLengthM,
      slendernessRatio,
      strongAxisSlendernessRatio,
      theoreticalEulerLoadKN,
      theoreticalStrongAxisEulerLoadKN,
      theoreticalEulerStressMPa,
      reliableBucklingCapacityKN,
      applicability,
      isEulerReliableCapacity,
      applicabilityHeadline,
      applicabilityWarning,
      appliedCompressionKN: 0,
      signedAxialForceKN: input.axialForceKN,
      appliedCompressiveStressMPa: 0,
      bucklingUtilizationRatio: null,
      bucklingSafetyFactor: null,
      theoreticalBucklingSafetyFactor: null,
      axialStressSafetyFactor: null,
      yieldSafetyFactor: null,
      failureAssessment: {
        axialStressStatus: 'unloaded',
        materialYieldStatus: 'unloaded',
        elasticBucklingStatus: 'not-in-compression',
        passesAxialStressButFailsBuckling: false,
        overallVerdict: isTension
          ? 'not-applicable-tension'
          : 'not-applicable-unloaded',
        verdictHeadline: isTension
          ? 'Tension Member — Buckling Not Triggered'
          : 'Zero-Force Member — No Compression Load',
        verdictSummary: isTension
          ? 'Euler buckling applies only to members under axial compression. Select a compression member (−C) to compare actual compressive force against critical buckling load.'
          : 'This bar currently experiences zero axial compression.',
        unverifiedFailureModes: ALWAYS_UNVERIFIED_MODES,
      },
    };
  }

  // Compression member safety ratios
  const axialStressSafetyFactor =
    resolvedMaterial.allowableStressMPa / appliedCompressiveStressMPa;
  const yieldSafetyFactor =
    resolvedMaterial.yieldStrengthMPa / appliedCompressiveStressMPa;
  const theoreticalBucklingSafetyFactor =
    theoreticalEulerLoadKN / appliedCompressionKN;

  const bucklingUtilizationRatio = isEulerReliableCapacity
    ? appliedCompressionKN / theoreticalEulerLoadKN
    : null;
  const bucklingSafetyFactor = isEulerReliableCapacity
    ? theoreticalEulerLoadKN / appliedCompressionKN
    : null;

  // Separate failure mode statuses
  const axialStressStatus: AxialStressFailureStatus =
    appliedCompressiveStressMPa > resolvedMaterial.allowableStressMPa + 1e-9
      ? 'exceeds-allowable'
      : 'within-allowable';

  const materialYieldStatus: MaterialYieldStatus =
    appliedCompressiveStressMPa > resolvedMaterial.yieldStrengthMPa + 1e-9
      ? 'exceeds-yield'
      : 'below-yield';

  let elasticBucklingStatus: ElasticBucklingCheckStatus;
  if (applicability === 'short-column-euler-invalid') {
    elasticBucklingStatus = 'euler-not-applicable-short';
  } else if (applicability === 'inelastic-transition-warning') {
    elasticBucklingStatus = 'euler-unreliable-inelastic';
  } else if (bucklingSafetyFactor! < 1.0 - 1e-9) {
    elasticBucklingStatus = 'buckling-predicted';
  } else if (bucklingSafetyFactor! < TARGET_SAFETY_FACTOR - 1e-9) {
    elasticBucklingStatus = 'low-buckling-margin';
  } else {
    elasticBucklingStatus = 'elastic-euler-within-margin';
  }

  const passesAxialStressButFailsBuckling =
    axialStressStatus === 'within-allowable' &&
    elasticBucklingStatus === 'buckling-predicted';

  const unverifiedFailureModes: string[] = [...ALWAYS_UNVERIFIED_MODES];
  if (applicability === 'inelastic-transition-warning') {
    unverifiedFailureModes.unshift(
      'Inelastic / tangent-modulus column buckling (λ_y ≤ λ < C_c): requires code column curve (e.g., AISC/Eurocode) beyond pure Euler theory'
    );
  }

  // Combined verdict — NEVER reports safe solely because axial stress is below allowable!
  let overallVerdict: CombinedStabilityVerdict;
  let verdictHeadline: string;
  let verdictSummary: string;

  if (materialYieldStatus === 'exceeds-yield') {
    overallVerdict = 'fails-material-yield';
    verdictHeadline = 'Material Compressive Yielding Exceeded';
    verdictSummary = `Compressive stress (${appliedCompressiveStressMPa.toFixed(
      1
    )} MPa) exceeds material yield/crushing strength (${
      resolvedMaterial.yieldStrengthMPa
    } MPa). The bar fails by material crushing regardless of elastic buckling.`;
  } else if (
    axialStressStatus === 'exceeds-allowable' &&
    elasticBucklingStatus === 'buckling-predicted'
  ) {
    overallVerdict = 'fails-both-stress-and-buckling';
    verdictHeadline = 'Exceeds Both Allowable Axial Stress & Euler Buckling Load';
    verdictSummary = `Actual compression (${appliedCompressionKN.toFixed(
      1
    )} kN) exceeds both the Euler critical buckling load (${theoreticalEulerLoadKN.toFixed(
      1
    )} kN, SF = ${bucklingSafetyFactor!.toFixed(
      2
    )}) and the allowable axial stress (${appliedCompressiveStressMPa.toFixed(
      1
    )} MPa > ${resolvedMaterial.allowableStressMPa} MPa).`;
  } else if (passesAxialStressButFailsBuckling) {
    overallVerdict = 'fails-elastic-buckling';
    verdictHeadline =
      'Unsafe: Elastic Buckling Governs Before Axial Stress Limit!';
    verdictSummary = `Even though axial stress (${appliedCompressiveStressMPa.toFixed(
      1
    )} MPa) stays below ${resolvedMaterial.shortName}’s allowable limit (${
      resolvedMaterial.allowableStressMPa
    } MPa, Axial SF = ${axialStressSafetyFactor.toFixed(
      2
    )}×), the bar is too slender: compression (${appliedCompressionKN.toFixed(
      1
    )} kN) exceeds Euler P_cr (${theoreticalEulerLoadKN.toFixed(
      1
    )} kN, Buckling SF = ${bucklingSafetyFactor!.toFixed(2)}×).`;
  } else if (axialStressStatus === 'exceeds-allowable') {
    overallVerdict = 'fails-allowable-stress';
    verdictHeadline = 'Allowable Axial Compressive Stress Exceeded';
    verdictSummary = `Compressive stress (${appliedCompressiveStressMPa.toFixed(
      1
    )} MPa) exceeds allowable stress (${
      resolvedMaterial.allowableStressMPa
    } MPa, Axial SF = ${axialStressSafetyFactor.toFixed(2)}×). ${
      applicability === 'short-column-euler-invalid'
        ? 'Because the member is short/stocky, compressive strength governs rather than elastic Euler buckling.'
        : applicability === 'inelastic-transition-warning'
          ? 'Inelastic buckling is also unverified in this intermediate slenderness range.'
          : ''
    }`;
  } else if (applicability === 'inelastic-transition-warning') {
    overallVerdict = 'unverified-inelastic-buckling';
    verdictHeadline =
      'Not Verified Safe — Intermediate Inelastic Buckling Zone';
    verdictSummary = `Axial stress (${appliedCompressiveStressMPa.toFixed(
      1
    )} MPa) is below allowable (${
      resolvedMaterial.allowableStressMPa
    } MPa), but λ = ${slendernessRatio.toFixed(
      1
    )} sits in the inelastic buckling transition (λ_y = ${resolvedMaterial.yieldSlendernessLambdaY.toFixed(
      1
    )} to C_c = ${resolvedMaterial.elasticTransitionSlendernessCc.toFixed(
      1
    )}). Pure Euler theory is non-conservative here; do not assume buckling safety without an inelastic column curve.`;
  } else if (applicability === 'short-column-euler-invalid') {
    // Stocky column below allowable stress — axial strength governs; check target margin
    if (axialStressSafetyFactor < TARGET_SAFETY_FACTOR - 1e-9) {
      overallVerdict = 'low-margin';
      verdictHeadline = 'Short Column — Low Axial Stress Margin (Euler N/A)';
      verdictSummary = `At λ = ${slendernessRatio.toFixed(
        1
      )} (< λ_y = ${resolvedMaterial.yieldSlendernessLambdaY.toFixed(
        1
      )}), elastic Euler buckling is not applicable. Axial compressive strength governs, and Axial SF = ${axialStressSafetyFactor.toFixed(
        2
      )}× is below the ${TARGET_SAFETY_FACTOR.toFixed(1)}× target.`;
    } else {
      overallVerdict = 'within-idealized-limits';
      verdictHeadline =
        'Short Column — Within Axial Stress Limit (Euler N/A; Real Modes Unverified)';
      verdictSummary = `At λ = ${slendernessRatio.toFixed(
        1
      )} (< λ_y = ${resolvedMaterial.yieldSlendernessLambdaY.toFixed(
        1
      )}), elastic Euler buckling does not govern; axial compressive stress (${appliedCompressiveStressMPa.toFixed(
        1
      )} MPa) has Axial SF = ${axialStressSafetyFactor.toFixed(
        2
      )}×. Real imperfections and connections remain unverified.`;
    }
  } else if (
    elasticBucklingStatus === 'low-buckling-margin' ||
    axialStressSafetyFactor < TARGET_SAFETY_FACTOR - 1e-9
  ) {
    overallVerdict = 'low-margin';
    verdictHeadline = 'Below 2.0× Target Safety Margin';
    verdictSummary = `Compression (${appliedCompressionKN.toFixed(
      1
    )} kN) is below idealized Euler P_cr (${theoreticalEulerLoadKN.toFixed(
      1
    )} kN), but Buckling SF = ${bucklingSafetyFactor!.toFixed(
      2
    )}× (Axial SF = ${axialStressSafetyFactor.toFixed(
      2
    )}×) falls short of the 2.00× design target.`;
  } else {
    overallVerdict = 'within-idealized-limits';
    verdictHeadline =
      'Within Idealized Elastic Buckling & Axial Stress Limits';
    verdictSummary = `Compression (${appliedCompressionKN.toFixed(
      1
    )} kN) stays below idealized Euler P_cr (${theoreticalEulerLoadKN.toFixed(
      1
    )} kN, Buckling SF = ${bucklingSafetyFactor!.toFixed(
      2
    )}×) and allowable axial stress (Axial SF = ${axialStressSafetyFactor.toFixed(
      2
    )}×). Real-world imperfections and connections remain outside this idealized check.`;
  }

  return {
    valid: true,
    status: 'evaluated',
    message: verdictHeadline,
    diagnosticDetail: verdictSummary,
    compressionState,
    material: resolvedMaterial,
    section,
    effectiveLengthFactorK: kFactor,
    boundaryConditionLabel: getBoundaryConditionLabel(kFactor),
    unsupportedLengthM: input.lengthM,
    effectiveLengthM,
    slendernessRatio,
    strongAxisSlendernessRatio,
    theoreticalEulerLoadKN,
    theoreticalStrongAxisEulerLoadKN,
    theoreticalEulerStressMPa,
    reliableBucklingCapacityKN,
    applicability,
    isEulerReliableCapacity,
    applicabilityHeadline,
    applicabilityWarning,
    appliedCompressionKN,
    signedAxialForceKN: input.axialForceKN,
    appliedCompressiveStressMPa,
    bucklingUtilizationRatio,
    bucklingSafetyFactor,
    theoreticalBucklingSafetyFactor,
    axialStressSafetyFactor,
    yieldSafetyFactor,
    failureAssessment: {
      axialStressStatus,
      materialYieldStatus,
      elasticBucklingStatus,
      passesAxialStressButFailsBuckling,
      overallVerdict,
      verdictHeadline,
      verdictSummary,
      unverifiedFailureModes,
    },
  };
}

/**
 * Compares solid square, solid circular, and solid rectangular (2:1 and 3:1) sections
 * at the EXACT same material, unsupported length, and cross-sectional area so Innovator
 * students can see why shape (second moment of area I_min) alters buckling capacity even
 * when area, mass, and cost are identical.
 */
export function compareEqualAreaCrossSections(options: {
  readonly areaCm2: number;
  readonly lengthM: number;
  readonly materialId: StructuralMaterialId;
  readonly axialForceKN: number;
  readonly effectiveLengthFactorK?: number;
}): EqualAreaSectionComparisonRow[] {
  const candidates: readonly {
    id: string;
    label: string;
    input: CrossSectionInput;
  }[] = [
    {
      id: 'square-equal-area',
      label: 'Solid Square (1:1)',
      input: createSectionDimensionsForArea('solid-square', options.areaCm2),
    },
    {
      id: 'circle-equal-area',
      label: 'Solid Circular',
      input: createSectionDimensionsForArea('solid-circle', options.areaCm2),
    },
    {
      id: 'rect-2to1-equal-area',
      label: 'Solid Rectangular (2:1)',
      input: createSectionDimensionsForArea(
        'solid-rectangle',
        options.areaCm2,
        2.0
      ),
    },
    {
      id: 'rect-3to1-equal-area',
      label: 'Solid Rectangular (3:1)',
      input: createSectionDimensionsForArea(
        'solid-rectangle',
        options.areaCm2,
        3.0
      ),
    },
  ];

  const evaluated = candidates.map((item) => ({
    item,
    res: analyzeEulerBuckling({
      axialForceKN: options.axialForceKN,
      lengthM: options.lengthM,
      materialId: options.materialId,
      section: item.input,
      effectiveLengthFactorK: options.effectiveLengthFactorK,
    }),
  }));

  const squareBaselineLoad =
    evaluated[0]?.res.theoreticalEulerLoadKN || 1;

  return evaluated
    .filter(({res}) => res.valid && res.section !== null)
    .map(({item, res}) => ({
      id: item.id,
      label: item.label,
      shape: item.input.shape,
      dimensionSummary: res.section!.dimensionSummary,
      areaCm2: res.section!.areaCm2,
      iMinCm4: res.section!.iMinCm4,
      iMaxCm4: res.section!.iMaxCm4,
      rMinMm: res.section!.rMinMm,
      slendernessRatio: res.slendernessRatio,
      theoreticalEulerLoadKN: res.theoreticalEulerLoadKN,
      reliableBucklingCapacityKN: res.reliableBucklingCapacityKN,
      relativeCapacityPercent:
        (res.theoreticalEulerLoadKN / squareBaselineLoad) * 100,
      applicability: res.applicability,
      bucklingSafetyFactor: res.bucklingSafetyFactor,
      overallVerdict: res.failureAssessment.overallVerdict,
    }));
}
