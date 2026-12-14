/**
 * Genustride Learn — Force & Ramp Friction Physics Engine
 *
 * Pure, deterministic 2D inclined-plane classical mechanics model.
 * Kept strictly separate from React UI presentation so calculations can be
 * tested directly and reused across age tiers without duplicating physics logic.
 */

export type SurfaceMaterialId =
  | 'ice'
  | 'polished-wood'
  | 'dry-wood'
  | 'rubber-asphalt'
  | 'custom';

export interface SurfaceMaterialPreset {
  readonly id: SurfaceMaterialId;
  readonly label: string;
  readonly explorerLabel: string;
  readonly description: string;
  readonly muStatic: number;
  readonly muKinetic: number;
  readonly surfaceColor: string;
  readonly textureColor: string;
  readonly roughnessLevel: 'very-smooth' | 'smooth' | 'medium' | 'rough' | 'custom';
}

export interface GravityPreset {
  readonly id: 'earth' | 'moon' | 'mars' | 'jupiter';
  readonly label: string;
  readonly gravityMs2: number;
  readonly note: string;
}

export interface ForceRampParams {
  readonly angleDeg: number; // 0 to 60 degrees
  readonly massKg: number; // 0.5 to 20 kg
  readonly surfaceId: SurfaceMaterialId;
  readonly muStatic: number; // 0.00 to 1.00
  readonly muKinetic: number; // 0.00 to muStatic
  readonly initialPositionM: number; // 0.0 to 7.0 m from top of 10 m ramp
  readonly gravityMs2: number; // 1.62 to 24.79 m/s^2
}

export interface ForceRampMotionState {
  readonly positionM: number; // distance from top of ramp [0, RAMP_LENGTH_M]
  readonly velocityMs: number; // downhill velocity >= 0 (m/s)
  readonly elapsedSec: number; // elapsed simulation time (s)
  readonly hasStartedMoving: boolean;
  readonly reachedBottom: boolean;
}

export type ForceRampRegime =
  | 'flat-at-rest'
  | 'resting-static'
  | 'sliding-accelerating'
  | 'sliding-constant'
  | 'sliding-decelerating'
  | 'reached-bottom';

export interface ForceRampPhysicsSnapshot {
  readonly angleRad: number;
  readonly weightN: number; // F_g = m * g
  readonly gravityParallelN: number; // F_parallel = m * g * sin(theta)
  readonly gravityPerpendicularN: number; // F_perp = m * g * cos(theta)
  readonly normalForceN: number; // N = m * g * cos(theta)
  readonly maxStaticFrictionN: number; // f_s,max = mu_s * N
  readonly kineticFrictionN: number; // f_k = mu_k * N
  readonly activeFrictionN: number; // actual friction magnitude opposing downhill tendency/motion
  readonly netForceN: number; // F_net along ramp (positive downhill, negative uphill deceleration)
  readonly accelerationMs2: number; // a = F_net / m
  readonly criticalSlipAngleDeg: number; // theta_c = atan(mu_s) in degrees
  readonly willBreakAwayFromRest: boolean;
  readonly regime: ForceRampRegime;
  readonly theoreticalTimeToBottomSec: number | null;
}

export const RAMP_LENGTH_M = 10.0;
export const MIN_ANGLE_DEG = 0;
export const MAX_ANGLE_DEG = 60;
export const MIN_MASS_KG = 0.5;
export const MAX_MASS_KG = 20.0;
export const MIN_INITIAL_POSITION_M = 0.0;
export const MAX_INITIAL_POSITION_M = 7.0;
export const MIN_GRAVITY_MS2 = 1.6;
export const MAX_GRAVITY_MS2 = 25.0;

const EPSILON = 1e-6;

export const SURFACE_MATERIAL_PRESETS: readonly SurfaceMaterialPreset[] = [
  {
    id: 'ice',
    label: 'Ice on Smooth Metal',
    explorerLabel: 'Very Smooth Ice',
    description: 'Slippery icy surface with very little rubbing resistance.',
    muStatic: 0.05,
    muKinetic: 0.03,
    surfaceColor: '#DBEAFE',
    textureColor: '#60A5FA',
    roughnessLevel: 'very-smooth',
  },
  {
    id: 'polished-wood',
    label: 'Polished Wood Board',
    explorerLabel: 'Smooth Wood',
    description: 'Sanded wooden ramp with gentle, predictable sliding.',
    muStatic: 0.25,
    muKinetic: 0.2,
    surfaceColor: '#FEF3C7',
    textureColor: '#D97706',
    roughnessLevel: 'smooth',
  },
  {
    id: 'dry-wood',
    label: 'Dry Wood on Wood',
    explorerLabel: 'Medium Wood',
    description: 'Everyday unpolished wood block resting on a dry wooden board.',
    muStatic: 0.45,
    muKinetic: 0.35,
    surfaceColor: '#FDE68A',
    textureColor: '#B45309',
    roughnessLevel: 'medium',
  },
  {
    id: 'rubber-asphalt',
    label: 'Rubber on Rough Mat / Asphalt',
    explorerLabel: 'Rough Grip Surface',
    description: 'High-grip rubber block on a rough surface that strongly resists sliding.',
    muStatic: 0.78,
    muKinetic: 0.62,
    surfaceColor: '#E2E8F0',
    textureColor: '#475569',
    roughnessLevel: 'rough',
  },
  {
    id: 'custom',
    label: 'Custom Friction (Manual μ)',
    explorerLabel: 'Custom Surface',
    description: 'Set static (μ_s) and kinetic (μ_k) friction coefficients directly.',
    muStatic: 0.4,
    muKinetic: 0.3,
    surfaceColor: '#E0F2FE',
    textureColor: '#0284C7',
    roughnessLevel: 'custom',
  },
] as const;

export const GRAVITY_PRESETS: readonly GravityPreset[] = [
  {
    id: 'earth',
    label: 'Earth',
    gravityMs2: 9.81,
    note: 'Standard Earth surface gravity (9.81 m/s²)',
  },
  {
    id: 'moon',
    label: 'Moon',
    gravityMs2: 1.62,
    note: 'About 1/6 of Earth gravity — smaller forces, same critical slip angle',
  },
  {
    id: 'mars',
    label: 'Mars',
    gravityMs2: 3.71,
    note: 'Roughly 38% of Earth gravity',
  },
  {
    id: 'jupiter',
    label: 'Jupiter',
    gravityMs2: 24.79,
    note: 'Strong gravity — rapid acceleration once static friction breaks',
  },
] as const;

export const PHYSICS_MODEL_ASSUMPTIONS: readonly {
  readonly title: string;
  readonly detail: string;
}[] = [
  {
    title: 'Rigid Sliding Block (Translational Motion Only)',
    detail:
      'The object is modeled as a rigid block sliding along a straight 10.0 m plane without rolling, bouncing, or tipping over at steep angles.',
  },
  {
    title: 'Coulomb Dry Friction (μ_k ≤ μ_s)',
    detail:
      'Static friction adjusts up to f_s,max = μ_s · N to oppose motion; once sliding begins, constant kinetic friction f_k = μ_k · N opposes velocity.',
  },
  {
    title: 'No Air Resistance',
    detail:
      'Aerodynamic drag is omitted so learners can isolate the direct relationship between gravity components, normal force, and surface friction.',
  },
  {
    title: 'Uniform Gravitational Field & Ideal Surface',
    detail:
      'Gravitational acceleration g is constant across the ramp, and surface roughness (μ_s, μ_k) is uniform from 0 m to 10 m.',
  },
] as const;

export function getSurfacePreset(
  surfaceId: SurfaceMaterialId
): SurfaceMaterialPreset {
  return (
    SURFACE_MATERIAL_PRESETS.find((preset) => preset.id === surfaceId) ||
    SURFACE_MATERIAL_PRESETS[2]
  );
}

export function clamp(
  value: number,
  min: number,
  max: number,
  fallback: number = min
): number {
  const safe = Number.isFinite(value) ? value : fallback;
  return Math.min(Math.max(safe, min), max);
}

/**
 * Sanitizes incoming simulation parameters so physical invariants always hold
 * (including finite bounds, 0 <= muKinetic <= muStatic <= 1, and valid ramp bounds).
 */
export function sanitizeForceRampParams(
  params: ForceRampParams
): ForceRampParams {
  const angleDeg = clamp(params.angleDeg, MIN_ANGLE_DEG, MAX_ANGLE_DEG, 0);
  const massKg = clamp(params.massKg, MIN_MASS_KG, MAX_MASS_KG, 2.0);
  const muStatic = clamp(params.muStatic, 0, 1, 0.4);
  const muKinetic = clamp(params.muKinetic, 0, muStatic, Math.min(0.3, muStatic));
  const initialPositionM = clamp(
    params.initialPositionM,
    MIN_INITIAL_POSITION_M,
    MAX_INITIAL_POSITION_M,
    0
  );
  const gravityMs2 = clamp(
    params.gravityMs2,
    MIN_GRAVITY_MS2,
    MAX_GRAVITY_MS2,
    9.81
  );

  return {
    ...params,
    angleDeg,
    massKg,
    muStatic,
    muKinetic,
    initialPositionM,
    gravityMs2,
  };
}

export function createInitialMotionState(
  initialPositionM: number
): ForceRampMotionState {
  const clampedPos = clamp(
    initialPositionM,
    MIN_INITIAL_POSITION_M,
    MAX_INITIAL_POSITION_M
  );
  return {
    positionM: clampedPos,
    velocityMs: 0,
    elapsedSec: 0,
    hasStartedMoving: false,
    reachedBottom: clampedPos >= RAMP_LENGTH_M - EPSILON,
  };
}

/**
 * Computes all instantaneous forces, normal reaction, friction regime,
 * net force, acceleration, critical slip angle, and analytical slide time.
 */
export function computeForceRampSnapshot(
  rawParams: ForceRampParams,
  motion: ForceRampMotionState
): ForceRampPhysicsSnapshot {
  const params = sanitizeForceRampParams(rawParams);
  const angleRad = (params.angleDeg * Math.PI) / 180;
  const sinTheta = Math.sin(angleRad);
  const cosTheta = Math.cos(angleRad);

  const weightN = params.massKg * params.gravityMs2;
  const gravityParallelN = weightN * sinTheta;
  const gravityPerpendicularN = weightN * cosTheta;
  const normalForceN = gravityPerpendicularN;

  const maxStaticFrictionN = params.muStatic * normalForceN;
  const kineticFrictionN = params.muKinetic * normalForceN;
  const criticalSlipAngleDeg = (Math.atan(params.muStatic) * 180) / Math.PI;

  const willBreakAwayFromRest =
    params.angleDeg > EPSILON &&
    gravityParallelN > maxStaticFrictionN + EPSILON;

  const remainingDistanceM = Math.max(0, RAMP_LENGTH_M - params.initialPositionM);
  const kineticAccelFromRest =
    willBreakAwayFromRest && params.massKg > 0
      ? (gravityParallelN - kineticFrictionN) / params.massKg
      : 0;
  const theoreticalTimeToBottomSec =
    willBreakAwayFromRest && kineticAccelFromRest > EPSILON && remainingDistanceM > 0
      ? Math.sqrt((2 * remainingDistanceM) / kineticAccelFromRest)
      : null;

  // Case 1: Block has reached the bottom stop of the ramp
  if (motion.reachedBottom || motion.positionM >= RAMP_LENGTH_M - EPSILON) {
    return {
      angleRad,
      weightN,
      gravityParallelN,
      gravityPerpendicularN,
      normalForceN,
      maxStaticFrictionN,
      kineticFrictionN,
      activeFrictionN: Math.min(gravityParallelN, maxStaticFrictionN),
      netForceN: 0,
      accelerationMs2: 0,
      criticalSlipAngleDeg,
      willBreakAwayFromRest,
      regime: 'reached-bottom',
      theoreticalTimeToBottomSec,
    };
  }

  // Case 2: Block is currently moving downhill (kinetic friction applies)
  if (motion.velocityMs > EPSILON) {
    const activeFrictionN = kineticFrictionN;
    const netForceN = gravityParallelN - activeFrictionN;
    const accelerationMs2 = netForceN / params.massKg;

    let regime: ForceRampRegime = 'sliding-constant';
    if (accelerationMs2 > 1e-4) {
      regime = 'sliding-accelerating';
    } else if (accelerationMs2 < -1e-4) {
      regime = 'sliding-decelerating';
    }

    return {
      angleRad,
      weightN,
      gravityParallelN,
      gravityPerpendicularN,
      normalForceN,
      maxStaticFrictionN,
      kineticFrictionN,
      activeFrictionN,
      netForceN,
      accelerationMs2,
      criticalSlipAngleDeg,
      willBreakAwayFromRest,
      regime,
      theoreticalTimeToBottomSec,
    };
  }

  // Case 3: Block is at rest on a completely flat surface
  if (params.angleDeg <= EPSILON) {
    return {
      angleRad,
      weightN,
      gravityParallelN: 0,
      gravityPerpendicularN: weightN,
      normalForceN: weightN,
      maxStaticFrictionN,
      kineticFrictionN,
      activeFrictionN: 0,
      netForceN: 0,
      accelerationMs2: 0,
      criticalSlipAngleDeg,
      willBreakAwayFromRest: false,
      regime: 'flat-at-rest',
      theoreticalTimeToBottomSec: null,
    };
  }

  // Case 4: Block is at rest and static friction holds it in equilibrium
  if (!willBreakAwayFromRest) {
    return {
      angleRad,
      weightN,
      gravityParallelN,
      gravityPerpendicularN,
      normalForceN,
      maxStaticFrictionN,
      kineticFrictionN,
      activeFrictionN: Math.min(gravityParallelN, maxStaticFrictionN), // Strict static ceiling invariant
      netForceN: 0,
      accelerationMs2: 0,
      criticalSlipAngleDeg,
      willBreakAwayFromRest: false,
      regime: 'resting-static',
      theoreticalTimeToBottomSec: null,
    };
  }

  // Case 5: At rest but downhill gravity exceeds max static friction -> breakaway into kinetic sliding
  const activeFrictionN = kineticFrictionN;
  const netForceN = Math.max(0, gravityParallelN - activeFrictionN);
  const accelerationMs2 = netForceN / params.massKg;

  return {
    angleRad,
    weightN,
    gravityParallelN,
    gravityPerpendicularN,
    normalForceN,
    maxStaticFrictionN,
    kineticFrictionN,
    activeFrictionN,
    netForceN,
    accelerationMs2,
    criticalSlipAngleDeg,
    willBreakAwayFromRest: true,
    regime: 'sliding-accelerating',
    theoreticalTimeToBottomSec,
  };
}

/**
 * Advances the block's 1D motion along the inclined plane by `dtSec` seconds
 * using exact constant-acceleration kinematics per step, with clean handling of:
 * - Static equilibrium hold (zero drift)
 * - Mid-slide deceleration to a complete stop (friction never pushes uphill)
 * - Exact arrival time at the bottom stop of the 10 m ramp
 */
export function stepForceRampMotion(
  rawParams: ForceRampParams,
  motion: ForceRampMotionState,
  dtSec: number
): ForceRampMotionState {
  if (!Number.isFinite(dtSec) || dtSec <= 0 || motion.reachedBottom) {
    return motion;
  }

  // Exact constant-acceleration kinematics allow larger deterministic steps
  // (e.g. +0.10 s manual stepping and 0.25 s Simplified Mode intervals) up to 1.0 s.
  const clampedDt = Math.min(dtSec, 1.0);
  const snapshot = computeForceRampSnapshot(rawParams, motion);

  if (snapshot.regime === 'reached-bottom') {
    return {
      ...motion,
      positionM: RAMP_LENGTH_M,
      reachedBottom: true,
    };
  }

  if (
    snapshot.regime === 'flat-at-rest' ||
    snapshot.regime === 'resting-static'
  ) {
    return {
      ...motion,
      velocityMs: 0,
      elapsedSec: motion.elapsedSec + clampedDt,
    };
  }

  const v0 = motion.velocityMs;
  const a = snapshot.accelerationMs2;

  // If decelerating, check if block comes to a halt before clampedDt ends
  if (a < -EPSILON && v0 > 0) {
    const timeToStop = -v0 / a;
    if (timeToStop <= clampedDt) {
      const stopDist = v0 * timeToStop + 0.5 * a * timeToStop * timeToStop;
      const nextPos = Math.min(RAMP_LENGTH_M, motion.positionM + Math.max(0, stopDist));
      const reachedBottom = nextPos >= RAMP_LENGTH_M - EPSILON;
      return {
        positionM: reachedBottom ? RAMP_LENGTH_M : nextPos,
        velocityMs: 0,
        elapsedSec: motion.elapsedSec + clampedDt,
        hasStartedMoving: true,
        reachedBottom,
      };
    }
  }

  // Exact kinematics over constant-acceleration step: s = s0 + v0*t + 0.5*a*t^2
  const deltaS = v0 * clampedDt + 0.5 * a * clampedDt * clampedDt;
  const nextVelocity = Math.max(0, v0 + a * clampedDt);
  const nextPosition = motion.positionM + Math.max(0, deltaS);

  // Check if block crosses the bottom of the ramp during this step
  if (nextPosition >= RAMP_LENGTH_M - EPSILON) {
    const remaining = Math.max(0, RAMP_LENGTH_M - motion.positionM);
    let dtToBottom = clampedDt;

    if (Math.abs(a) > EPSILON) {
      const discriminant = v0 * v0 + 2 * a * remaining;
      if (discriminant >= 0) {
        const solved = (-v0 + Math.sqrt(discriminant)) / a;
        if (solved >= 0 && solved <= clampedDt) {
          dtToBottom = solved;
        }
      }
    } else if (v0 > EPSILON) {
      dtToBottom = Math.min(clampedDt, remaining / v0);
    }

    return {
      positionM: RAMP_LENGTH_M,
      velocityMs: Math.max(0, v0 + a * dtToBottom),
      elapsedSec: motion.elapsedSec + dtToBottom,
      hasStartedMoving: true,
      reachedBottom: true,
    };
  }

  return {
    positionM: nextPosition,
    velocityMs: nextVelocity,
    elapsedSec: motion.elapsedSec + clampedDt,
    hasStartedMoving: motion.hasStartedMoving || nextVelocity > EPSILON,
    reachedBottom: false,
  };
}
