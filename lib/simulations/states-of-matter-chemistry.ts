/**
 * Genustride Learn — States of Matter & Molecular Motion Chemistry Engine
 *
 * Pure, deterministic 2D thermodynamic + molecular motion educational model.
 * Kept strictly independent from React UI, Physics, and Biology simulation modules
 * so enthalpy/temperature curves, latent heat plateaus, evaporation vs. boiling,
 * sublimation/deposition, and energy conservation can be unit-tested directly.
 */

export type MatterPhase = 'solid' | 'liquid' | 'gas';

export type PhaseTransitionProcess =
  | 'none'
  | 'melting'
  | 'freezing'
  | 'evaporating'
  | 'boiling'
  | 'condensing'
  | 'sublimating'
  | 'depositing';

export type PressureRegime = 'standard' | 'low-pressure';

export type ThermalActionMode = 'cool' | 'hold' | 'heat';

export interface StatesOfMatterParams {
  readonly initialState: MatterPhase;
  readonly pressureRegime: PressureRegime;
  readonly thermalMode: ThermalActionMode;
  readonly heatRateKJPerSec: number; // magnitude of heating/cooling power (0.5 to 4.0 kJ/mol·s)
  readonly simulationSpeed: number; // 0.5 to 2.0 x
}

export interface MatterMolecule {
  readonly id: number;
  readonly x: number; // vessel coordinates within [VESSEL_LEFT..VESSEL_RIGHT]
  readonly y: number; // vessel coordinates within [VESSEL_TOP..VESSEL_BOTTOM]
  readonly vx: number; // px / s
  readonly vy: number; // px / s
  readonly anchorX: number; // crystalline solid lattice home x
  readonly anchorY: number; // crystalline solid lattice home y
  readonly angleRad: number; // molecular orientation (visual dipole rotation)
  readonly phaseRole: MatterPhase; // individual molecule's current local phase role
  readonly wallCollisionGlow: number; // 0..1 brief visual flash when hitting vessel wall
}

export interface HeatingCurvePoint {
  readonly energyKJ: number;
  readonly temperatureC: number;
  readonly phase: MatterPhase;
}

export interface StatesOfMatterState {
  readonly elapsedSec: number;
  readonly thermalEnergyKJ: number; // conserved total specific thermal energy (kJ/mol above T_MIN)
  readonly cumulativeEnergyAddedKJ: number; // net heat transferred in (+) or out (-)
  readonly lastThermalDirection: -1 | 0 | 1; // remembers recent heating/cooling sign for transition labeling
  readonly molecules: readonly MatterMolecule[];
  readonly heatingCurve: readonly HeatingCurvePoint[];
  readonly rngState: number;
}

export interface StatesOfMatterSnapshot {
  readonly temperatureC: number;
  readonly temperatureK: number;
  readonly thermalEnergyKJ: number;
  readonly sensibleEnergyKJ: number; // energy associated with temperature rise
  readonly latentPotentialKJ: number; // intermolecular potential energy stored in phase breaks
  readonly avgKineticEnergyKJPerMol: number; // (3/2) * R * T_K (always > 0; solid molecules vibrate!)
  readonly relativeRmsSpeed: number; // normalized vs. 0 °C (273.15 K = 1.00)
  readonly averageSpacingNm: number; // illustrative mean intermolecular separation (nm)
  readonly intermolecularAttractionIndex: number; // 0.05 (gas) to 1.00 (cold solid)
  readonly vaporPressureAtm: number; // educational vapor pressure curve (reaches 1.0 atm at 100 °C)
  readonly externalPressureAtm: number; // 1.0 atm standard, 0.0026 atm low-pressure sublimation regime
  readonly dominantPhase: MatterPhase;
  readonly isOnPhasePlateau: boolean;
  readonly solidFraction: number; // 0..1
  readonly liquidFraction: number; // 0..1
  readonly gasFraction: number; // 0..1
  readonly evaporatingMoleculeCount: number; // surface molecules escaping below boiling point
  readonly transitionProcess: PhaseTransitionProcess;
  readonly maxEnergyKJ: number;
}

export interface ThermodynamicCurveSpec {
  readonly pressureRegime: PressureRegime;
  readonly externalPressureAtm: number;
  readonly minTempC: number;
  readonly maxTempC: number;
  readonly meltTempC: number;
  readonly boilTempC: number;
  readonly sublimationTempC: number;
  readonly cSolid: number; // kJ / (mol·K)
  readonly cLiquid: number;
  readonly cGas: number;
  readonly latentFusionKJ: number;
  readonly latentVaporizationKJ: number;
  readonly latentSublimationKJ: number; // = latentFusionKJ + latentVaporizationKJ (Hess's Law)
  readonly eMeltStart: number;
  readonly eMeltEnd: number;
  readonly eBoilStart: number;
  readonly eBoilEnd: number;
  readonly eSubStart: number;
  readonly eSubEnd: number;
  readonly eMax: number;
}

// Stage and observation vessel geometry (deterministic SVG coordinates)
export const STAGE_W = 760;
export const STAGE_H = 460;
export const VESSEL_LEFT = 148;
export const VESSEL_RIGHT = 602;
export const VESSEL_TOP = 64;
export const VESSEL_BOTTOM = 358;
export const VESSEL_WIDTH = VESSEL_RIGHT - VESSEL_LEFT;
export const VESSEL_HEIGHT = VESSEL_BOTTOM - VESSEL_TOP;
export const LIQUID_SURFACE_Y = 216;
export const MOLECULE_RADIUS_PX = 8.5; // CONSTANT across all states & temperatures!

export const MIN_TEMP_C = -40;
export const MAX_TEMP_C = 140;
export const KELVIN_OFFSET = 273.15;
export const GAS_CONSTANT_KJ_PER_MOL_K = 0.008314462618; // R in kJ/(mol·K)

export const MOLECULE_COUNT = 36;
export const MAX_CURVE_POINTS = 400;

/**
 * Educational piecewise enthalpy-temperature parameters.
 * Preserves authentic physical relationships (L_v > L_f, C_l > C_s ≈ C_g,
 * constant-temperature phase plateaus, and exact Kirchhoff/Hess state-function
 * enthalpy consistency between standard and low-pressure paths) while scaling
 * slopes and plateau widths so learners can observe full transitions in 15–30 s.
 */
export const STANDARD_CURVE_SPEC: ThermodynamicCurveSpec = (() => {
  const minTempC = MIN_TEMP_C;
  const maxTempC = MAX_TEMP_C;
  const meltTempC = 0;
  const boilTempC = 100;
  const sublimationTempC = -10;
  const cSolid = 0.12;
  const cLiquid = 0.14;
  const cGas = 0.11;
  const latentFusionKJ = 6.0;
  const latentVaporizationKJ = 16.0;
  // Kirchhoff's Law: L_sub(T_sub) = L_f(T_m) + L_v(T_b) + (T_m - T_sub)(C_s - C_g) + (T_b - T_m)(C_l - C_g)
  // Ensures total enthalpy from -40 °C solid to +140 °C gas is path-independent (45.20 kJ/mol).
  const latentSublimationKJ = Number(
    (
      latentFusionKJ +
      latentVaporizationKJ +
      (meltTempC - sublimationTempC) * (cSolid - cGas) +
      (boilTempC - meltTempC) * (cLiquid - cGas)
    ).toFixed(4)
  ); // 25.10 kJ/mol

  const eMeltStart = (meltTempC - minTempC) * cSolid; // 4.80
  const eMeltEnd = eMeltStart + latentFusionKJ; // 10.80
  const eBoilStart = eMeltEnd + (boilTempC - meltTempC) * cLiquid; // 24.80
  const eBoilEnd = eBoilStart + latentVaporizationKJ; // 40.80
  const eMax = eBoilEnd + (maxTempC - boilTempC) * cGas; // 45.20

  return {
    pressureRegime: 'standard',
    externalPressureAtm: 1.0,
    minTempC,
    maxTempC,
    meltTempC,
    boilTempC,
    sublimationTempC,
    cSolid,
    cLiquid,
    cGas,
    latentFusionKJ,
    latentVaporizationKJ,
    latentSublimationKJ,
    eMeltStart,
    eMeltEnd,
    eBoilStart,
    eBoilEnd,
    eSubStart: 0,
    eSubEnd: 0,
    eMax,
  };
})();

export const LOW_PRESSURE_CURVE_SPEC: ThermodynamicCurveSpec = (() => {
  const minTempC = MIN_TEMP_C;
  const maxTempC = MAX_TEMP_C;
  const meltTempC = 0;
  const boilTempC = 100;
  const sublimationTempC = -10;
  const cSolid = 0.12;
  const cLiquid = 0.14;
  const cGas = 0.11;
  const latentFusionKJ = 6.0;
  const latentVaporizationKJ = 16.0;
  // Exact Kirchhoff-consistent sublimation enthalpy at -10 °C: 25.10 kJ/mol
  const latentSublimationKJ = STANDARD_CURVE_SPEC.latentSublimationKJ;

  const eSubStart = (sublimationTempC - minTempC) * cSolid; // 3.60
  const eSubEnd = eSubStart + latentSublimationKJ; // 28.70
  const eMax = Number((eSubEnd + (maxTempC - sublimationTempC) * cGas).toFixed(4)); // 45.20 (matches standard path!)

  return {
    pressureRegime: 'low-pressure',
    // Calibrated to water-like ice equilibrium vapor pressure at -10 °C (~0.0026 atm < 0.0060 atm triple point)
    externalPressureAtm: 0.0026,
    minTempC,
    maxTempC,
    meltTempC,
    boilTempC,
    sublimationTempC,
    cSolid,
    cLiquid,
    cGas,
    latentFusionKJ,
    latentVaporizationKJ,
    latentSublimationKJ,
    eMeltStart: 0,
    eMeltEnd: 0,
    eBoilStart: 0,
    eBoilEnd: 0,
    eSubStart,
    eSubEnd,
    eMax,
  };
})();

export const CHEMISTRY_MODEL_ASSUMPTIONS: readonly {
  readonly title: string;
  readonly detail: string;
}[] = [
  {
    title: 'Classroom-Scaled Thermodynamic Constants vs. Experimental Water Data',
    detail:
      'Models an idealized water-like polar substance (melting at 0 °C, boiling at 100 °C at 1.0 atm) with classroom-scaled constants (L_f = 6.0 kJ/mol at 0 °C, L_v = 16.0 kJ/mol at 100 °C, C_s = 0.12, C_l = 0.14, C_g = 0.11 kJ/mol·K) so every slope and plateau completes in seconds. Experimental water has L_f = 6.01 kJ/mol, L_v = 40.65 kJ/mol (at 100 °C), L_sub ≈ 51.06 kJ/mol (near 0 °C), and liquid molar heat capacity ≈ 0.0753 kJ/mol·K.',
  },
  {
    title: 'Enthalpy Conservation, Plateaus & Kirchhoff Reference-Temperature Consistency',
    detail:
      'Total thermal energy strictly equals sensible energy plus latent potential energy. During constant-pressure phase plateaus, temperature and average kinetic energy (E_k = 3/2 R T_K) stay constant while intermolecular potential energy changes. Because C_s, C_l, and C_g differ, the low-pressure sublimation enthalpy at −10 °C follows Kirchhoff’s Law (L_sub = 25.1 kJ/mol) so total enthalpy from −40 °C solid to +140 °C gas (45.2 kJ/mol) is path-independent.',
  },
  {
    title: 'Simplified Clausius–Clapeyron Vapor Pressure, Evaporation & Boiling',
    detail:
      'Vapor pressure uses a simplified two-branch Clausius–Clapeyron educational curve anchored at water’s approximate triple point (0 °C, 0.0060 atm), normal boiling point (100 °C, 1.00 atm), and −10 °C ice sublimation point (0.0026 atm)—not a full IAPWS experimental steam table. Below 100 °C, higher-energy surface molecules escape (surface evaporation); bulk boiling throughout the liquid starts when P_vap reaches P_ext.',
  },
  {
    title: 'Representative 2D Molecules with Speed Spread, Not Atomistic MD',
    detail:
      'The 36 animated molecules keep a constant diameter across all states (heating changes speed and spacing, never particle size). Individual molecules have a broad spread of speeds around the temperature-controlled RMS speed (illustrating a thermal speed distribution rather than identical speeds), without solving full quantum or Lennard-Jones molecular dynamics.',
  },
  {
    title: 'Low-Pressure Sublimation & Deposition Regime (0.0026 atm at −10 °C)',
    detail:
      'Below water’s triple-point pressure (~0.0060 atm), no stable liquid phase exists. The low-pressure regime models P_ext = 0.0026 atm (matching the simplified ice vapor-pressure curve at −10 °C, close to real ice’s ~0.00257 atm at −10 °C), so heating drives direct sublimation (solid → gas) and cooling drives deposition (gas → solid).',
  },
] as const;

export function getCurveSpec(regime: PressureRegime): ThermodynamicCurveSpec {
  return regime === 'low-pressure'
    ? LOW_PRESSURE_CURVE_SPEC
    : STANDARD_CURVE_SPEC;
}

export function clampFinite(
  value: number,
  min: number,
  max: number,
  fallback: number = min
): number {
  const safe = Number.isFinite(value) ? value : fallback;
  return Math.min(Math.max(safe, min), max);
}

export function sanitizeStatesOfMatterParams(
  params: StatesOfMatterParams
): StatesOfMatterParams {
  const validInitial: MatterPhase =
    params.initialState === 'solid' ||
    params.initialState === 'liquid' ||
    params.initialState === 'gas'
      ? params.initialState
      : 'solid';
  const validPressure: PressureRegime =
    params.pressureRegime === 'low-pressure' ? 'low-pressure' : 'standard';
  const validThermal: ThermalActionMode =
    params.thermalMode === 'heat' ||
    params.thermalMode === 'cool' ||
    params.thermalMode === 'hold'
      ? params.thermalMode
      : 'hold';

  // Low-pressure regime has no stable liquid phase; redirect liquid start to solid cleanly
  const resolvedInitial: MatterPhase =
    validPressure === 'low-pressure' && validInitial === 'liquid'
      ? 'solid'
      : validInitial;

  return {
    initialState: resolvedInitial,
    pressureRegime: validPressure,
    thermalMode: validThermal,
    heatRateKJPerSec: clampFinite(params.heatRateKJPerSec, 0.5, 4.0, 2.0),
    simulationSpeed: clampFinite(params.simulationSpeed, 0.5, 2.0, 1.0),
  };
}

/**
 * Deterministic seeded PRNG (Mulberry32) so SSR and initial client renders
 * produce identical molecular positions with zero hydration mismatch.
 */
function nextRand(state: number): {value: number; nextState: number} {
  const s = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return {value, nextState: s >>> 0};
}

/**
 * Maps a requested single-phase temperature (in °C) to its exact specific thermal
 * energy (kJ/mol) along the substance's thermodynamic curve.
 */
export function temperatureToThermalEnergyKJ(
  temperatureC: number,
  regime: PressureRegime = 'standard',
  preferPhaseOnPlateau: MatterPhase = 'liquid'
): number {
  const spec = getCurveSpec(regime);
  const t = clampFinite(temperatureC, spec.minTempC, spec.maxTempC, 20);

  if (regime === 'low-pressure') {
    if (t < spec.sublimationTempC - 1e-6) {
      return (t - spec.minTempC) * spec.cSolid;
    }
    if (t > spec.sublimationTempC + 1e-6) {
      return spec.eSubEnd + (t - spec.sublimationTempC) * spec.cGas;
    }
    return preferPhaseOnPlateau === 'gas'
      ? spec.eSubEnd
      : preferPhaseOnPlateau === 'solid'
        ? spec.eSubStart
        : (spec.eSubStart + spec.eSubEnd) * 0.5;
  }

  if (t < spec.meltTempC - 1e-6) {
    return (t - spec.minTempC) * spec.cSolid;
  }
  if (Math.abs(t - spec.meltTempC) <= 1e-6) {
    if (preferPhaseOnPlateau === 'solid') return spec.eMeltStart;
    if (preferPhaseOnPlateau === 'liquid') return spec.eMeltEnd;
    return (spec.eMeltStart + spec.eMeltEnd) * 0.5;
  }
  if (t < spec.boilTempC - 1e-6) {
    return spec.eMeltEnd + (t - spec.meltTempC) * spec.cLiquid;
  }
  if (Math.abs(t - spec.boilTempC) <= 1e-6) {
    if (preferPhaseOnPlateau === 'liquid') return spec.eBoilStart;
    if (preferPhaseOnPlateau === 'gas') return spec.eBoilEnd;
    return (spec.eBoilStart + spec.eBoilEnd) * 0.5;
  }
  return spec.eBoilEnd + (t - spec.boilTempC) * spec.cGas;
}

export function getInitialTemperatureForPhase(
  phase: MatterPhase,
  regime: PressureRegime = 'standard'
): number {
  if (phase === 'solid') return -20;
  if (phase === 'gas') return 120;
  return regime === 'low-pressure' ? -20 : 25;
}

/**
 * Generates reference curve coordinates (Energy vs. Temperature) for plotting
 * the theoretical heating/cooling curve underneath the student's live path.
 */
export function getReferenceHeatingCurve(
  regime: PressureRegime
): readonly HeatingCurvePoint[] {
  const spec = getCurveSpec(regime);
  if (regime === 'low-pressure') {
    return [
      {energyKJ: 0, temperatureC: spec.minTempC, phase: 'solid'},
      {energyKJ: spec.eSubStart, temperatureC: spec.sublimationTempC, phase: 'solid'},
      {energyKJ: spec.eSubEnd, temperatureC: spec.sublimationTempC, phase: 'gas'},
      {energyKJ: spec.eMax, temperatureC: spec.maxTempC, phase: 'gas'},
    ];
  }
  return [
    {energyKJ: 0, temperatureC: spec.minTempC, phase: 'solid'},
    {energyKJ: spec.eMeltStart, temperatureC: spec.meltTempC, phase: 'solid'},
    {energyKJ: spec.eMeltEnd, temperatureC: spec.meltTempC, phase: 'liquid'},
    {energyKJ: spec.eBoilStart, temperatureC: spec.boilTempC, phase: 'liquid'},
    {energyKJ: spec.eBoilEnd, temperatureC: spec.boilTempC, phase: 'gas'},
    {energyKJ: spec.eMax, temperatureC: spec.maxTempC, phase: 'gas'},
  ];
}

/**
 * Simplified two-branch educational Clausius–Clapeyron vapor-pressure curve:
 * - Liquid–vapor branch (T >= 0 °C): anchored at triple point (0 °C, 0.0060 atm)
 *   and normal boiling point (100 °C, 1.000 atm).
 * - Solid–vapor branch (T < 0 °C): anchored at triple point (0 °C, 0.0060 atm)
 *   and low-pressure sublimation point (−10 °C, 0.0026 atm, matching real ice's
 *   ~0.00257 atm within ~1%).
 * Explicitly an educational approximation rather than an IAPWS steam table.
 */
const TRIPLE_POINT_PRESSURE_ATM = 0.006;
const TRIPLE_POINT_TEMP_K = KELVIN_OFFSET; // 273.15 K (0 °C)
const BOIL_POINT_TEMP_K = 100 + KELVIN_OFFSET; // 373.15 K (100 °C)
const SUB_POINT_TEMP_K = -10 + KELVIN_OFFSET; // 263.15 K (−10 °C)
const LIQUID_VAPOR_SLOPE_K =
  Math.log(1.0 / TRIPLE_POINT_PRESSURE_ATM) /
  (1 / TRIPLE_POINT_TEMP_K - 1 / BOIL_POINT_TEMP_K); // ~5214.6 K
const SOLID_VAPOR_SLOPE_K =
  Math.log(TRIPLE_POINT_PRESSURE_ATM / LOW_PRESSURE_CURVE_SPEC.externalPressureAtm) /
  (1 / SUB_POINT_TEMP_K - 1 / TRIPLE_POINT_TEMP_K); // ~6003.9 K

export function computeVaporPressureAtm(temperatureC: number): number {
  const clampedC = clampFinite(temperatureC, MIN_TEMP_C, MAX_TEMP_C, 25);
  const tK = clampedC + KELVIN_OFFSET;
  if (clampedC >= 0) {
    const p = Math.exp(LIQUID_VAPOR_SLOPE_K * (1 / BOIL_POINT_TEMP_K - 1 / tK));
    return clampFinite(p, 0.0001, 4.0, 0.03);
  }
  const p =
    TRIPLE_POINT_PRESSURE_ATM *
    Math.exp(SOLID_VAPOR_SLOPE_K * (1 / TRIPLE_POINT_TEMP_K - 1 / tK));
  return clampFinite(p, 0.00005, TRIPLE_POINT_PRESSURE_ATM, 0.0026);
}

/**
 * Computes exact thermodynamic quantities from total thermal energy `E_total`.
 * Guarantees `sensibleEnergyKJ + latentPotentialKJ === thermalEnergyKJ` strictly.
 */
export function computeStatesOfMatterSnapshot(
  rawParams: StatesOfMatterParams,
  state: StatesOfMatterState
): StatesOfMatterSnapshot {
  const params = sanitizeStatesOfMatterParams(rawParams);
  const spec = getCurveSpec(params.pressureRegime);
  const energy = clampFinite(state.thermalEnergyKJ, 0, spec.eMax, 0);

  let temperatureC = spec.minTempC;
  let sensibleEnergyKJ = 0;
  let latentPotentialKJ = 0;
  let solidFraction = 0;
  let liquidFraction = 0;
  let gasFraction = 0;
  let isOnPhasePlateau = false;
  let dominantPhase: MatterPhase = 'solid';
  let transitionProcess: PhaseTransitionProcess = 'none';

  const activeDir: -1 | 0 | 1 =
    params.thermalMode === 'heat'
      ? 1
      : params.thermalMode === 'cool'
        ? -1
        : state.lastThermalDirection;

  if (params.pressureRegime === 'low-pressure') {
    if (energy < spec.eSubStart) {
      temperatureC = spec.minTempC + energy / spec.cSolid;
      sensibleEnergyKJ = energy;
      latentPotentialKJ = 0;
      solidFraction = 1;
      dominantPhase = 'solid';
    } else if (energy <= spec.eSubEnd) {
      temperatureC = spec.sublimationTempC;
      sensibleEnergyKJ = spec.eSubStart;
      latentPotentialKJ = energy - spec.eSubStart;
      const fracGas = clampFinite(
        latentPotentialKJ / spec.latentSublimationKJ,
        0,
        1,
        0
      );
      gasFraction = fracGas;
      solidFraction = 1 - fracGas;
      isOnPhasePlateau = fracGas > 0.005 && fracGas < 0.995;
      dominantPhase = fracGas >= 0.5 ? 'gas' : 'solid';
      if (isOnPhasePlateau) {
        transitionProcess = activeDir < 0 ? 'depositing' : 'sublimating';
      }
    } else {
      temperatureC = spec.sublimationTempC + (energy - spec.eSubEnd) / spec.cGas;
      sensibleEnergyKJ = spec.eSubStart + (energy - spec.eSubEnd);
      latentPotentialKJ = spec.latentSublimationKJ;
      gasFraction = 1;
      dominantPhase = 'gas';
    }
  } else {
    if (energy < spec.eMeltStart) {
      temperatureC = spec.minTempC + energy / spec.cSolid;
      sensibleEnergyKJ = energy;
      latentPotentialKJ = 0;
      solidFraction = 1;
      dominantPhase = 'solid';
    } else if (energy <= spec.eMeltEnd) {
      temperatureC = spec.meltTempC;
      sensibleEnergyKJ = spec.eMeltStart;
      latentPotentialKJ = energy - spec.eMeltStart;
      const fracLiq = clampFinite(
        latentPotentialKJ / spec.latentFusionKJ,
        0,
        1,
        0
      );
      liquidFraction = fracLiq;
      solidFraction = 1 - fracLiq;
      isOnPhasePlateau = fracLiq > 0.005 && fracLiq < 0.995;
      dominantPhase = fracLiq >= 0.5 ? 'liquid' : 'solid';
      if (isOnPhasePlateau) {
        transitionProcess = activeDir < 0 ? 'freezing' : 'melting';
      }
    } else if (energy < spec.eBoilStart) {
      temperatureC = spec.meltTempC + (energy - spec.eMeltEnd) / spec.cLiquid;
      sensibleEnergyKJ = spec.eMeltStart + (energy - spec.eMeltEnd);
      latentPotentialKJ = spec.latentFusionKJ;
      liquidFraction = 1;
      dominantPhase = 'liquid';
    } else if (energy <= spec.eBoilEnd) {
      temperatureC = spec.boilTempC;
      sensibleEnergyKJ = spec.eMeltStart + (spec.eBoilStart - spec.eMeltEnd);
      latentPotentialKJ = spec.latentFusionKJ + (energy - spec.eBoilStart);
      const fracGas = clampFinite(
        (energy - spec.eBoilStart) / spec.latentVaporizationKJ,
        0,
        1,
        0
      );
      gasFraction = fracGas;
      liquidFraction = 1 - fracGas;
      isOnPhasePlateau = fracGas > 0.005 && fracGas < 0.995;
      dominantPhase = fracGas >= 0.5 ? 'gas' : 'liquid';
      if (isOnPhasePlateau) {
        transitionProcess = activeDir < 0 ? 'condensing' : 'boiling';
      }
    } else {
      temperatureC = spec.boilTempC + (energy - spec.eBoilEnd) / spec.cGas;
      sensibleEnergyKJ =
        spec.eMeltStart +
        (spec.eBoilStart - spec.eMeltEnd) +
        (energy - spec.eBoilEnd);
      latentPotentialKJ = spec.latentFusionKJ + spec.latentVaporizationKJ;
      gasFraction = 1;
      dominantPhase = 'gas';
    }
  }

  // Surface evaporation below boiling point (liquid state at 1.0 atm when T > 1 °C)
  const vaporPressureAtm = computeVaporPressureAtm(temperatureC);
  let evaporatingMoleculeCount = 0;
  if (
    params.pressureRegime === 'standard' &&
    !isOnPhasePlateau &&
    liquidFraction > 0.99 &&
    temperatureC > 1 &&
    vaporPressureAtm < spec.externalPressureAtm - 1e-6
  ) {
    // Smoothly scales from 1 surface vapor molecule in cool liquid to 6 near 95 °C
    evaporatingMoleculeCount = Math.min(
      6,
      Math.max(1, Math.round((temperatureC + 6) / 16))
    );
    if (transitionProcess === 'none') {
      transitionProcess = 'evaporating';
    }
  }

  const temperatureK = temperatureC + KELVIN_OFFSET;
  const avgKineticEnergyKJPerMol = 1.5 * GAS_CONSTANT_KJ_PER_MOL_K * temperatureK;
  const relativeRmsSpeed = Math.sqrt(temperatureK / KELVIN_OFFSET);

  // Illustrative mean intermolecular spacing (nm) and cohesive attraction index (0..1)
  // Solid: tightly packed (~0.30 nm, attraction ~0.92–1.00)
  // Liquid: close sliding (~0.32–0.36 nm, attraction ~0.58–0.72)
  // Gas: widely separated (~2.6–3.4 nm, weak attraction ~0.05)
  const thermalExpansionNm = Math.max(0, temperatureC + 40) * 0.00025;
  const averageSpacingNm =
    solidFraction * (0.29 + thermalExpansionNm * 0.4) +
    liquidFraction * (0.33 + thermalExpansionNm) +
    gasFraction * (2.6 + Math.max(0, temperatureC - 100) * 0.015);

  const intermolecularAttractionIndex = clampFinite(
    solidFraction * 0.96 + liquidFraction * 0.64 + gasFraction * 0.06,
    0.05,
    1.0,
    0.5
  );

  return {
    temperatureC: temperatureC || 0,
    temperatureK,
    thermalEnergyKJ: energy,
    sensibleEnergyKJ: sensibleEnergyKJ || 0,
    latentPotentialKJ: latentPotentialKJ || 0,
    avgKineticEnergyKJPerMol,
    relativeRmsSpeed,
    averageSpacingNm,
    intermolecularAttractionIndex,
    vaporPressureAtm,
    externalPressureAtm: spec.externalPressureAtm,
    dominantPhase,
    isOnPhasePlateau,
    solidFraction,
    liquidFraction,
    gasFraction,
    evaporatingMoleculeCount,
    transitionProcess,
    maxEnergyKJ: spec.eMax,
  };
}

/**
 * Generates neat 6x6 crystalline lattice anchor points centered along the
 * bottom of the observation vessel (hexagonal-offset solid packing).
 */
function buildSolidLatticeAnchors(): readonly {x: number; y: number}[] {
  const cols = 6;
  const rows = 6;
  const spacingX = 28;
  const spacingY = 24;
  const gridWidth = (cols - 1) * spacingX + spacingX * 0.5;
  const startX = VESSEL_LEFT + (VESSEL_WIDTH - gridWidth) * 0.5 + 8;
  const baseY = VESSEL_BOTTOM - 22;

  const anchors: {x: number; y: number}[] = [];
  // Order bottom-to-top so upper crystal layers melt/sublimate first (physically intuitive!)
  for (let row = 0; row < rows; row++) {
    const rowOffset = row % 2 === 1 ? spacingX * 0.45 : 0;
    const y = baseY - row * spacingY;
    for (let col = 0; col < cols; col++) {
      const x = startX + col * spacingX + rowOffset;
      anchors.push({x, y});
    }
  }
  return anchors;
}

const SOLID_LATTICE_ANCHORS = buildSolidLatticeAnchors();

/**
 * Assigns each molecule its phase role deterministically from top lattice layers
 * downward: top rows melt/sublimate first, and bottom rows condense/freeze first.
 */
function computeMoleculePhaseRoles(
  snapshot: StatesOfMatterSnapshot
): readonly MatterPhase[] {
  const total = MOLECULE_COUNT;
  const solidCount = Math.round(snapshot.solidFraction * total);
  const gasCount = Math.min(
    total - solidCount,
    Math.round(snapshot.gasFraction * total) + snapshot.evaporatingMoleculeCount
  );
  const liquidCount = Math.max(0, total - solidCount - gasCount);

  const roles: MatterPhase[] = new Array<MatterPhase>(total);
  // Indices 0..solidCount-1 are bottom crystal layers -> solid
  for (let i = 0; i < total; i++) {
    if (i < solidCount) {
      roles[i] = 'solid';
    } else if (i < solidCount + liquidCount) {
      roles[i] = 'liquid';
    } else {
      roles[i] = 'gas';
    }
  }
  return roles;
}

function createSeededMolecules(
  snapshot: StatesOfMatterSnapshot,
  seed = 202608
): {molecules: MatterMolecule[]; rngState: number} {
  let rng = seed;
  const rand = () => {
    const r = nextRand(rng);
    rng = r.nextState;
    return r.value;
  };

  const roles = computeMoleculePhaseRoles(snapshot);
  const speedScale = snapshot.relativeRmsSpeed;
  const molecules: MatterMolecule[] = [];

  const innerLeft = VESSEL_LEFT + MOLECULE_RADIUS_PX + 6;
  const innerRight = VESSEL_RIGHT - MOLECULE_RADIUS_PX - 6;
  const innerTop = VESSEL_TOP + MOLECULE_RADIUS_PX + 6;
  const innerBottom = VESSEL_BOTTOM - MOLECULE_RADIUS_PX - 6;

  for (let i = 0; i < MOLECULE_COUNT; i++) {
    const anchor = SOLID_LATTICE_ANCHORS[i];
    const role = roles[i];
    const angleRad = rand() * Math.PI * 2;
    const vAngle = rand() * Math.PI * 2;
    // 2D Rayleigh / Maxwell–Boltzmann-like speed multiplier (~0.42 to ~1.85, RMS ≈ 1.0)
    // Ensures individual molecules have realistic speed variety rather than identical kinetic energy!
    const u = Math.max(0.05, Math.min(0.96, rand()));
    const boltzmannMult = clampFinite(Math.sqrt(-Math.log(1 - u)), 0.42, 1.85, 1.0);

    if (role === 'solid') {
      const vibAmp = 1.6 + speedScale * 1.4;
      const spd = 18 * speedScale * boltzmannMult;
      molecules.push({
        id: i + 1,
        x: anchor.x + (rand() - 0.5) * vibAmp,
        y: anchor.y + (rand() - 0.5) * vibAmp,
        vx: Math.cos(vAngle) * spd,
        vy: Math.sin(vAngle) * spd,
        anchorX: anchor.x,
        anchorY: anchor.y,
        angleRad,
        phaseRole: 'solid',
        wallCollisionGlow: 0,
      });
    } else if (role === 'liquid') {
      // Arrange loosely across lower vessel pool with natural disorder (non-crystalline)
      const col = i % 9;
      const row = Math.floor(i / 9);
      const cellW = (innerRight - innerLeft - 24) / 9;
      const lx = clampFinite(
        innerLeft + 14 + col * cellW + (rand() - 0.5) * 18,
        innerLeft,
        innerRight,
        anchor.x
      );
      const ly = clampFinite(
        VESSEL_BOTTOM - 22 - row * 28 + (rand() - 0.5) * 14,
        LIQUID_SURFACE_Y + 12,
        innerBottom,
        anchor.y
      );
      const spd = 52 * speedScale * boltzmannMult;
      molecules.push({
        id: i + 1,
        x: lx,
        y: ly,
        vx: Math.cos(vAngle) * spd,
        vy: Math.sin(vAngle) * spd,
        anchorX: anchor.x,
        anchorY: anchor.y,
        angleRad,
        phaseRole: 'liquid',
        wallCollisionGlow: 0,
      });
    } else {
      // Gas (or surface-evaporating vapor molecules): dispersed across headspace / full vessel
      const maxY =
        snapshot.liquidFraction > 0.25 ? LIQUID_SURFACE_Y - 14 : innerBottom;
      const gx = innerLeft + rand() * (innerRight - innerLeft);
      const gy = innerTop + rand() * Math.max(30, maxY - innerTop);
      const spd = 135 * speedScale * boltzmannMult;
      molecules.push({
        id: i + 1,
        x: gx,
        y: gy,
        vx: Math.cos(vAngle) * spd,
        vy: Math.sin(vAngle) * spd,
        anchorX: anchor.x,
        anchorY: anchor.y,
        angleRad,
        phaseRole: 'gas',
        wallCollisionGlow: 0,
      });
    }
  }

  return {molecules, rngState: rng};
}

export function createInitialStatesOfMatterState(
  rawParams: StatesOfMatterParams,
  overrideTempC?: number
): StatesOfMatterState {
  const params = sanitizeStatesOfMatterParams(rawParams);
  const startTempC =
    overrideTempC !== undefined && Number.isFinite(overrideTempC)
      ? clampFinite(overrideTempC, MIN_TEMP_C, MAX_TEMP_C, 25)
      : getInitialTemperatureForPhase(params.initialState, params.pressureRegime);

  const energyKJ = temperatureToThermalEnergyKJ(
    startTempC,
    params.pressureRegime,
    params.initialState
  );

  const bootstrapState: StatesOfMatterState = {
    elapsedSec: 0,
    thermalEnergyKJ: energyKJ,
    cumulativeEnergyAddedKJ: 0,
    lastThermalDirection: 0,
    molecules: [],
    heatingCurve: [],
    rngState: 202608,
  };

  const snap = computeStatesOfMatterSnapshot(params, bootstrapState);
  const {molecules, rngState} = createSeededMolecules(snap, 202608);

  return {
    ...bootstrapState,
    molecules,
    heatingCurve: [
      {
        energyKJ: snap.thermalEnergyKJ,
        temperatureC: snap.temperatureC,
        phase: snap.dominantPhase,
      },
    ],
    rngState,
  };
}

/**
 * Jumps directly to a target temperature (e.g., when student drags the Temperature
 * slider), updating total energy cleanly and aligning molecule phase roles and
 * thermal speeds immediately.
 */
export function setStatesOfMatterTemperature(
  rawParams: StatesOfMatterParams,
  state: StatesOfMatterState,
  targetTempC: number
): StatesOfMatterState {
  const params = sanitizeStatesOfMatterParams(rawParams);
  const prevSnap = computeStatesOfMatterSnapshot(params, state);
  const preferPhase: MatterPhase =
    params.pressureRegime === 'low-pressure'
      ? targetTempC >= LOW_PRESSURE_CURVE_SPEC.sublimationTempC
        ? 'gas'
        : 'solid'
      : targetTempC >= 100
        ? 'gas'
        : targetTempC <= 0
          ? 'solid'
          : 'liquid';
  const nextEnergy = temperatureToThermalEnergyKJ(
    targetTempC,
    params.pressureRegime,
    preferPhase
  );
  const deltaE = nextEnergy - state.thermalEnergyKJ;
  const nextBase: StatesOfMatterState = {
    ...state,
    thermalEnergyKJ: nextEnergy,
    cumulativeEnergyAddedKJ: state.cumulativeEnergyAddedKJ + deltaE,
    lastThermalDirection: deltaE > 1e-4 ? 1 : deltaE < -1e-4 ? -1 : state.lastThermalDirection,
  };
  const nextSnap = computeStatesOfMatterSnapshot(params, nextBase);

  // If phase jumped, crossed a phase plateau, or started from t≈0, re-layout molecules and
  // restart the curve trace cleanly so no thermodynamically impossible diagonal line crosses a plateau.
  const phaseJumped = prevSnap.dominantPhase !== nextSnap.dominantPhase;
  const crossedPlateau = prevSnap.isOnPhasePlateau || nextSnap.isOnPhasePlateau;
  if (phaseJumped || crossedPlateau || state.elapsedSec < 0.05) {
    const {molecules, rngState} = createSeededMolecules(
      nextSnap,
      (state.rngState ^ 0x9e3779b9) >>> 0 || 202608
    );
    return {
      ...nextBase,
      molecules,
      heatingCurve: [
        {
          energyKJ: nextSnap.thermalEnergyKJ,
          temperatureC: nextSnap.temperatureC,
          phase: nextSnap.dominantPhase,
        },
      ],
      rngState,
    };
  }

  // Same single-phase branch: rescale speeds by sqrt(T_new / T_old) and reposition any
  // molecules whose evaporation/condensation role changed (so vapor never sits underwater
  // and liquid never hovers in headspace while paused).
  const speedRatio = clampFinite(
    nextSnap.relativeRmsSpeed / Math.max(0.2, prevSnap.relativeRmsSpeed),
    0.5,
    2.0,
    1.0
  );
  const roles = computeMoleculePhaseRoles(nextSnap);
  let rng = state.rngState;
  const rand = () => {
    const r = nextRand(rng);
    rng = r.nextState;
    return r.value;
  };
  const innerLeft = VESSEL_LEFT + MOLECULE_RADIUS_PX + 6;
  const innerRight = VESSEL_RIGHT - MOLECULE_RADIUS_PX - 6;
  const innerTop = VESSEL_TOP + MOLECULE_RADIUS_PX + 6;
  const innerBottom = VESSEL_BOTTOM - MOLECULE_RADIUS_PX - 6;

  const molecules = state.molecules.map((m, idx) => {
    const nextRole = roles[idx];
    let x = m.x;
    let y = m.y;
    let vx = clampFinite(m.vx * speedRatio, -260, 260, m.vx);
    let vy = clampFinite(m.vy * speedRatio, -260, 260, m.vy);

    if (nextRole !== m.phaseRole) {
      const vAngle = rand() * Math.PI * 2;
      const u = Math.max(0.08, Math.min(0.94, rand()));
      const mult = clampFinite(Math.sqrt(-Math.log(1 - u)), 0.45, 1.8, 1.0);
      if (nextRole === 'gas') {
        const maxY =
          nextSnap.liquidFraction > 0.25 ? LIQUID_SURFACE_Y - 16 : innerBottom;
        x = innerLeft + rand() * (innerRight - innerLeft);
        y = innerTop + rand() * Math.max(24, maxY - innerTop);
        const spd = 135 * nextSnap.relativeRmsSpeed * mult;
        vx = Math.cos(vAngle) * spd;
        vy = Math.sin(vAngle) * spd;
      } else if (nextRole === 'liquid') {
        x = innerLeft + rand() * (innerRight - innerLeft);
        y =
          LIQUID_SURFACE_Y +
          14 +
          rand() * Math.max(20, innerBottom - (LIQUID_SURFACE_Y + 14));
        const spd = 52 * nextSnap.relativeRmsSpeed * mult;
        vx = Math.cos(vAngle) * spd;
        vy = Math.sin(vAngle) * spd;
      } else {
        x = m.anchorX + (rand() - 0.5) * 3;
        y = m.anchorY + (rand() - 0.5) * 3;
      }
    }

    return {
      ...m,
      x,
      y,
      vx,
      vy,
      phaseRole: nextRole,
    };
  });

  const nextCurve = appendCurvePoint(state.heatingCurve, nextSnap);
  return {
    ...nextBase,
    molecules,
    heatingCurve: nextCurve,
    rngState: rng,
  };
}

function appendCurvePoint(
  curve: readonly HeatingCurvePoint[],
  snap: StatesOfMatterSnapshot
): readonly HeatingCurvePoint[] {
  const last = curve[curve.length - 1];
  if (
    last &&
    Math.abs(last.energyKJ - snap.thermalEnergyKJ) < 0.18 &&
    Math.abs(last.temperatureC - snap.temperatureC) < 0.3
  ) {
    return curve;
  }
  const next = [
    ...curve,
    {
      energyKJ: snap.thermalEnergyKJ,
      temperatureC: snap.temperatureC,
      phase: snap.dominantPhase,
    },
  ];
  return next.length > MAX_CURVE_POINTS
    ? next.slice(next.length - MAX_CURVE_POINTS)
    : next;
}

/**
 * Advances thermodynamic energy, phase transitions, and 2D molecular motion
 * by `dtSec` seconds (sub-stepped for numerical stability).
 */
export function stepStatesOfMatterState(
  rawParams: StatesOfMatterParams,
  state: StatesOfMatterState,
  dtSec: number
): StatesOfMatterState {
  if (!Number.isFinite(dtSec) || dtSec <= 0) {
    return state;
  }

  const params = sanitizeStatesOfMatterParams(rawParams);
  const spec = getCurveSpec(params.pressureRegime);
  const totalDt = Math.min(dtSec * params.simulationSpeed, 2.0);
  const subSteps = Math.max(1, Math.ceil(totalDt / 0.05));
  const h = totalDt / subSteps;

  let energyKJ = clampFinite(state.thermalEnergyKJ, 0, spec.eMax, 0);
  let cumEnergy = state.cumulativeEnergyAddedKJ;
  let lastDir = state.lastThermalDirection;
  let elapsed = state.elapsedSec;
  let rng = state.rngState;
  let molecules = state.molecules.map((m) => ({...m}));
  let curve = state.heatingCurve;

  const innerLeft = VESSEL_LEFT + MOLECULE_RADIUS_PX + 4;
  const innerRight = VESSEL_RIGHT - MOLECULE_RADIUS_PX - 4;
  const innerTop = VESSEL_TOP + MOLECULE_RADIUS_PX + 4;
  const innerBottom = VESSEL_BOTTOM - MOLECULE_RADIUS_PX - 4;

  const rand = () => {
    const r = nextRand(rng);
    rng = r.nextState;
    return r.value;
  };

  for (let step = 0; step < subSteps; step++) {
    // 1. Update total thermal energy strictly from heating/cooling rate (energy conservation!)
    const signedPower =
      params.thermalMode === 'heat'
        ? params.heatRateKJPerSec
        : params.thermalMode === 'cool'
          ? -params.heatRateKJPerSec
          : 0;

    if (signedPower !== 0) {
      const nextEnergy = clampFinite(energyKJ + signedPower * h, 0, spec.eMax, energyKJ);
      const actualDeltaE = nextEnergy - energyKJ;
      energyKJ = nextEnergy;
      cumEnergy += actualDeltaE;
      lastDir = signedPower > 0 ? 1 : -1;
    }

    elapsed += h;

    const snap = computeStatesOfMatterSnapshot(params, {
      elapsedSec: elapsed,
      thermalEnergyKJ: energyKJ,
      cumulativeEnergyAddedKJ: cumEnergy,
      lastThermalDirection: lastDir,
      molecules,
      heatingCurve: curve,
      rngState: rng,
    });

    const roles = computeMoleculePhaseRoles(snap);
    const rms = snap.relativeRmsSpeed;

    // 2. Advance each molecule according to its phase role & temperature-driven kinetic energy
    const nextMols: MatterMolecule[] = new Array(molecules.length);
    for (let i = 0; i < molecules.length; i++) {
      const m = molecules[i];
      const role = roles[i];
      let {x, y, vx, vy, angleRad, wallCollisionGlow} = m;
      wallCollisionGlow = Math.max(0, wallCollisionGlow - h * 2.8);

      if (role === 'solid') {
        // Spring tether back to crystalline lattice anchor + continuous thermal vibration!
        // Vibration speed & amplitude scale with sqrt(T_K) and NEVER drop to zero.
        const kSpring = 32;
        const damping = 0.88;
        const vibJitter = (24 + rms * 34) * Math.sqrt(h);
        vx = (vx + (m.anchorX - x) * kSpring * h) * damping + (rand() - 0.5) * vibJitter;
        vy = (vy + (m.anchorY - y) * kSpring * h) * damping + (rand() - 0.5) * vibJitter;

        x += vx * h;
        y += vy * h;

        // Keep vibrating closely around lattice site unless condensing back from gas/liquid
        const maxDrift = 4.2 + rms * 4.5;
        const dx = x - m.anchorX;
        const dy = y - m.anchorY;
        const dist = Math.hypot(dx, dy);
        if (dist > maxDrift && m.phaseRole === 'solid') {
          x = m.anchorX + (dx / dist) * maxDrift;
          y = m.anchorY + (dy / dist) * maxDrift;
        }
        angleRad += (rand() - 0.5) * 1.4 * h;
      } else if (role === 'liquid') {
        // Close cohesive motion in lower chamber: gravity + thermal agitation + sliding flow
        const targetSpeed = 52 * rms;
        const thermalKick = (32 + rms * 28) * Math.sqrt(h);
        vx += (rand() - 0.5) * thermalKick;
        vy += (rand() - 0.5) * thermalKick + 110 * h; // gentle gravity holds liquid at vessel bottom

        // Soft top boundary near liquid surface (molecules can gently bob above meniscus)
        const liquidCeiling =
          LIQUID_SURFACE_Y + (1 - snap.liquidFraction) * 48;
        if (y < liquidCeiling) {
          vy += (liquidCeiling - y) * 16 * h;
        }

        // Clamp individual speed to a broad physical range without collapsing speed variety
        const curSpd = Math.hypot(vx, vy) || 1;
        const minLiqSpd = 18 * rms;
        const maxLiqSpd = 115 * rms;
        if (curSpd < minLiqSpd || curSpd > maxLiqSpd) {
          const clampedSpd = clampFinite(curSpd, minLiqSpd, maxLiqSpd, 52 * rms);
          vx = (vx / curSpd) * clampedSpd;
          vy = (vy / curSpd) * clampedSpd;
        }

        x += vx * h;
        y += vy * h;
        angleRad += (vx * 0.02 + (rand() - 0.5) * 2.5) * h;
      } else {
        // Gas (or surface-evaporated vapor molecule): free high-speed straight-line flight!
        // Preserves a natural speed distribution across molecules (collective RMS thermostat
        // applied after collision step rather than equalizing every particle's speed).
        if (m.phaseRole !== 'gas') {
          // Newly boiled / evaporated / sublimated molecule launches upward with varied thermal speed
          const launchAngle = -Math.PI * 0.15 - rand() * Math.PI * 0.7;
          const u = Math.max(0.08, Math.min(0.94, rand()));
          const launchMult = clampFinite(Math.sqrt(-Math.log(1 - u)), 0.55, 1.75, 1.0);
          const launchSpd = 135 * rms * launchMult;
          vx = Math.cos(launchAngle) * launchSpd;
          vy = Math.sin(launchAngle) * launchSpd;
        } else {
          const curSpd = Math.hypot(vx, vy) || 1;
          const minGasSpd = 42 * rms;
          const maxGasSpd = 265 * rms;
          if (curSpd < minGasSpd || curSpd > maxGasSpd) {
            const clampedSpd = clampFinite(curSpd, minGasSpd, maxGasSpd, 135 * rms);
            vx = (vx / curSpd) * clampedSpd;
            vy = (vy / curSpd) * clampedSpd;
          }
        }

        x += vx * h;
        y += vy * h;
        angleRad += (vx * 0.035) * h;

        // If surface-evaporated vapor above an active liquid pool, keep mostly in headspace
        if (snap.liquidFraction > 0.35 && y > LIQUID_SURFACE_Y - 12 && vy > 0) {
          y = LIQUID_SURFACE_Y - 12;
          vy = -Math.abs(vy);
        }
      }

      // Elastic chamber wall reflections (with subtle collision indicator for gas)
      if (x < innerLeft) {
        x = innerLeft;
        vx = Math.abs(vx);
        if (role === 'gas') wallCollisionGlow = 1;
      } else if (x > innerRight) {
        x = innerRight;
        vx = -Math.abs(vx);
        if (role === 'gas') wallCollisionGlow = 1;
      }
      if (y < innerTop) {
        y = innerTop;
        vy = Math.abs(vy);
        if (role === 'gas') wallCollisionGlow = 1;
      } else if (y > innerBottom) {
        y = innerBottom;
        vy = -Math.abs(vy);
        if (role === 'gas') wallCollisionGlow = 1;
      }

      nextMols[i] = {
        ...m,
        x,
        y,
        vx: clampFinite(vx, -280, 280, 0),
        vy: clampFinite(vy, -280, 280, 0),
        angleRad,
        phaseRole: role,
        wallCollisionGlow,
      };
    }

    // 3. Pairwise short-range steric repulsion / elastic collisions (exchanges kinetic energy!)
    const minSep = MOLECULE_RADIUS_PX * 2.15;
    const minSepSq = minSep * minSep;
    for (let i = 0; i < nextMols.length; i++) {
      for (let j = i + 1; j < nextMols.length; j++) {
        const a = nextMols[i];
        const b = nextMols[j];
        if (a.phaseRole === 'solid' && b.phaseRole === 'solid') continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dSq = dx * dx + dy * dy;
        if (dSq > 1e-4 && dSq < minSepSq) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const ny = dy / d;
          const overlap = (minSep - d) * 0.5;

          const aMovable = a.phaseRole !== 'solid';
          const bMovable = b.phaseRole !== 'solid';
          const ax = aMovable ? clampFinite(a.x - nx * overlap, innerLeft, innerRight, a.x) : a.x;
          const ay = aMovable ? clampFinite(a.y - ny * overlap, innerTop, innerBottom, a.y) : a.y;
          const bx = bMovable ? clampFinite(b.x + nx * overlap, innerLeft, innerRight, b.x) : b.x;
          const by = bMovable ? clampFinite(b.y + ny * overlap, innerTop, innerBottom, b.y) : b.y;

          // Elastic impulse along line of centers (redistributes speed between colliding molecules)
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const relNormal = rvx * nx + rvy * ny;
          let avx = a.vx;
          let avy = a.vy;
          let bvx = b.vx;
          let bvy = b.vy;
          if (relNormal < 0) {
            const impulse = relNormal * 0.96;
            if (aMovable) {
              avx += impulse * nx;
              avy += impulse * ny;
            }
            if (bMovable) {
              bvx -= impulse * nx;
              bvy -= impulse * ny;
            }
          }
          nextMols[i] = {...a, x: ax, y: ay, vx: avx, vy: avy};
          nextMols[j] = {...b, x: bx, y: by, vx: bvx, vy: bvy};
        }
      }
    }

    // 4. Collective ensemble RMS thermostat (scales mean kinetic energy with T_K while
    //    preserving each molecule's individual speed variation — never equalizing speeds!)
    for (const phaseKind of ['liquid', 'gas'] as const) {
      const targetRms = (phaseKind === 'gas' ? 135 : 52) * rms;
      let sumSq = 0;
      let count = 0;
      for (let i = 0; i < nextMols.length; i++) {
        if (nextMols[i].phaseRole === phaseKind) {
          sumSq += nextMols[i].vx * nextMols[i].vx + nextMols[i].vy * nextMols[i].vy;
          count++;
        }
      }
      if (count > 0) {
        const currentRms = Math.sqrt(sumSq / count);
        if (currentRms > 1e-3) {
          const desiredRatio = clampFinite(targetRms / currentRms, 0.75, 1.35, 1.0);
          const scale = 1 + (desiredRatio - 1) * 0.22;
          for (let i = 0; i < nextMols.length; i++) {
            const mol = nextMols[i];
            if (mol.phaseRole === phaseKind) {
              nextMols[i] = {
                ...mol,
                vx: clampFinite(mol.vx * scale, -280, 280, mol.vx),
                vy: clampFinite(mol.vy * scale, -280, 280, mol.vy),
              };
            }
          }
        }
      }
    }

    molecules = nextMols;

    // Record heating/cooling curve on every substep so large +0.5s steps at high power
    // trace exact plateau corners without clipping!
    curve = appendCurvePoint(curve, snap);
  }

  return {
    elapsedSec: elapsed,
    thermalEnergyKJ: energyKJ,
    cumulativeEnergyAddedKJ: cumEnergy,
    lastThermalDirection: lastDir,
    molecules,
    heatingCurve: curve,
    rngState: rng,
  };
}
