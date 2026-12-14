/**
 * Genustride Learn — Cell Membrane, Diffusion & Osmosis Biological Engine
 *
 * Pure, deterministic 2D compartmental + molecular transport model.
 * Kept strictly independent from React UI and Physics simulation modules so
 * biological transport calculations (diffusion, osmosis, selective permeability,
 * tonicity, and dynamic equilibrium) can be unit-tested directly.
 */

export type MembranePermeabilityId =
  | 'water-only'
  | 'selective-small'
  | 'freely-permeable'
  | 'low-permeability'
  | 'custom';

export type WaterEnvironmentPresetId =
  | 'fresh-water'
  | 'balanced-saline'
  | 'concentrated-brine'
  | 'custom';

export type TonicityState = 'hypotonic' | 'isotonic' | 'hypertonic';

export type CellStructuralState = 'swollen' | 'balanced' | 'shrunken';

export type ParticleKind = 'water' | 'large-solute' | 'small-diffusing';

export interface MembranePermeabilityPreset {
  readonly id: MembranePermeabilityId;
  readonly label: string;
  readonly explorerLabel: string;
  readonly description: string;
  readonly waterPermeability: number; // 0.0 to 1.0 (aquaporin conductivity)
  readonly smallSolutePermeability: number; // 0.0 to 1.0 (small diffusing solutes, e.g. O2)
  readonly largeSolutePermeability: number; // 0.0 to 1.0 (large dissolved solutes, e.g. sugar/salt)
}

export interface WaterEnvironmentPreset {
  readonly id: WaterEnvironmentPresetId;
  readonly label: string;
  readonly explorerLabel: string;
  readonly outsideSolutePct: number;
  readonly note: string;
}

export interface CellMembraneParams {
  readonly initialInsideSolutePct: number; // 0.0 to 10.0 %
  readonly initialOutsideSolutePct: number; // 0.0 to 10.0 %
  readonly waterEnvironmentId: WaterEnvironmentPresetId;
  readonly permeabilityId: MembranePermeabilityId;
  readonly waterPermeability: number; // 0.05 to 1.00
  readonly smallSolutePermeability: number; // 0.00 to 1.00
  readonly largeSolutePermeability: number; // 0.00 to 1.00
  readonly simulationSpeed: number; // 0.5 to 2.0 x
}

export interface CellularParticle {
  readonly id: number;
  readonly kind: ParticleKind;
  readonly x: number; // stage coordinates [0..STAGE_W]
  readonly y: number; // stage coordinates [0..STAGE_H]
  readonly vx: number; // px / s
  readonly vy: number; // px / s
  readonly side: 'inside' | 'outside';
}

export interface CellMembraneState {
  readonly elapsedSec: number;
  readonly cellVolumeRatio: number; // 1.00 = baseline isotonic volume, bounded [MIN_VOL, MAX_VOL]
  readonly insideSoluteAmount: number; // conserved solute units = insidePct * cellVolumeRatio
  readonly outsideSoluteAmount: number; // conserved solute units = outsidePct * outsideVolumeRatio
  readonly insideSmallDiffusingAmount: number; // small permeable solute (e.g. O2) inside
  readonly outsideSmallDiffusingAmount: number; // small permeable solute outside
  readonly cumulativeNetWaterIn: number; // + into cell, - out of cell
  readonly cumulativeNetSoluteIn: number; // + into cell, - out of cell
  readonly particles: readonly CellularParticle[];
  readonly rngState: number;
}

export interface CellMembraneSnapshot {
  readonly insideSolutePct: number; // current intracellular solute concentration (%)
  readonly outsideSolutePct: number; // current extracellular solute concentration (%)
  readonly insideOsmolarityMOsm: number; // ~50 mOsm/L per 1% solute (educational scale)
  readonly outsideOsmolarityMOsm: number;
  readonly insideFreeWaterPct: number; // 100 - insideSolutePct (relative water availability)
  readonly outsideFreeWaterPct: number; // 100 - outsideSolutePct
  readonly insideSmallDiffusingPct: number; // small diffusing molecule concentration inside (%)
  readonly outsideSmallDiffusingPct: number; // small diffusing molecule concentration outside (%)
  readonly outsideVolumeRatio: number;
  readonly effectiveOsmoticGradientPct: number; // sigma * (C_in - C_out); + drives water IN
  readonly soluteConcentrationGradientPct: number; // C_out - C_in; + drives solute diffusion IN
  readonly smallDiffusingGradientPct: number; // C_small_out - C_small_in
  readonly netWaterFluxPerSec: number; // + into cell, - out of cell
  readonly netLargeSoluteFluxPerSec: number; // + into cell, - out of cell (0 if impermeable)
  readonly netSmallDiffusingFluxPerSec: number; // + into cell, - out of cell
  readonly waterInwardThermalRate: number; // random water crossings IN (always > 0 if P_w > 0)
  readonly waterOutwardThermalRate: number; // random water crossings OUT (always > 0 if P_w > 0)
  readonly tonicity: TonicityState;
  readonly cellStructuralState: CellStructuralState;
  readonly isAtOsmoticEquilibrium: boolean;
  readonly isAtDiffusionEquilibrium: boolean;
  readonly isAtDynamicEquilibrium: boolean;
  readonly cellRadiusPx: number;
}

export const STAGE_W = 760;
export const STAGE_H = 460;
export const CELL_CX = 380;
export const CELL_CY = 232;
export const BASE_CELL_RADIUS_PX = 112;

export const MIN_SOLUTE_PCT = 0.0;
export const MAX_SOLUTE_PCT = 10.0;
export const INITIAL_CELL_VOLUME = 1.0;
export const INITIAL_OUTSIDE_VOLUME = 3.0;
export const TOTAL_SYSTEM_VOLUME = INITIAL_CELL_VOLUME + INITIAL_OUTSIDE_VOLUME;
export const MIN_CELL_VOLUME = 0.58;
export const MAX_CELL_VOLUME = 1.42;

export const INITIAL_SMALL_DIFFUSING_INSIDE_PCT = 1.0;
export const INITIAL_SMALL_DIFFUSING_OUTSIDE_PCT = 6.0;

const OSMOTIC_RATE_CONST = 0.022; // calibrated so shifts unfold clearly over 5–20 s
const LARGE_DIFFUSION_RATE_CONST = 0.065;
const SMALL_DIFFUSION_RATE_CONST = 0.14;
const EQUILIBRIUM_CONC_TOL = 0.12; // % difference threshold for isotonic/equilibrium classification
const EQUILIBRIUM_FLUX_TOL = 0.0025;
const MOSM_PER_PCT = 50; // educational scale: 6% ~ 300 mOsm/L

export const MEMBRANE_PERMEABILITY_PRESETS: readonly MembranePermeabilityPreset[] = [
  {
    id: 'water-only',
    label: 'Selectively Permeable (Water Only)',
    explorerLabel: 'Water Gate Only',
    description:
      'Water crosses freely through aquaporin channels while dissolved solutes are blocked—classic osmosis.',
    waterPermeability: 1.0,
    smallSolutePermeability: 0.0,
    largeSolutePermeability: 0.0,
  },
  {
    id: 'selective-small',
    label: 'Selectively Permeable (Water + Small O₂)',
    explorerLabel: 'Water + Tiny Oxygen',
    description:
      'Water and tiny oxygen molecules pass through the membrane, while larger sugar/salt solutes stay blocked.',
    waterPermeability: 1.0,
    smallSolutePermeability: 0.65,
    largeSolutePermeability: 0.0,
  },
  {
    id: 'freely-permeable',
    label: 'Porous Membrane (Water + Solutes)',
    explorerLabel: 'Wide Open Pores',
    description:
      'Both water and large solutes cross the membrane—solutes diffuse directly down their gradient to equalize.',
    waterPermeability: 1.0,
    smallSolutePermeability: 0.85,
    largeSolutePermeability: 0.65,
  },
  {
    id: 'low-permeability',
    label: 'Tight Membrane (Low Permeability)',
    explorerLabel: 'Slow Narrow Gates',
    description:
      'Fewer open water channels slow down osmosis without changing which way water naturally flows.',
    waterPermeability: 0.25,
    smallSolutePermeability: 0.0,
    largeSolutePermeability: 0.0,
  },
  {
    id: 'custom',
    label: 'Custom Permeability (Manual P_w / P_s)',
    explorerLabel: 'Custom Membrane',
    description:
      'Adjust water permeability (P_w) and large-solute permeability (P_s) independently.',
    waterPermeability: 0.85,
    smallSolutePermeability: 0.5,
    largeSolutePermeability: 0.0,
  },
] as const;

export const WATER_ENVIRONMENT_PRESETS: readonly WaterEnvironmentPreset[] = [
  {
    id: 'fresh-water',
    label: 'Fresh / Dilute Solution',
    explorerLabel: 'Lots of Free Water',
    outsideSolutePct: 0.5,
    note: 'Abundant free water outside (0.5% solute) — typically hypotonic',
  },
  {
    id: 'balanced-saline',
    label: 'Balanced Saline',
    explorerLabel: 'Matched Water & Solutes',
    outsideSolutePct: 3.0,
    note: 'Matches typical 3.0% intracellular solute concentration — isotonic',
  },
  {
    id: 'concentrated-brine',
    label: 'Concentrated Salt / Sugar',
    explorerLabel: 'Very Crowded Outside',
    outsideSolutePct: 8.0,
    note: 'High external solute (8.0%) leaves less free water outside — hypertonic',
  },
  {
    id: 'custom',
    label: 'Custom External Solution',
    explorerLabel: 'Custom Outside Mix',
    outsideSolutePct: 3.0,
    note: 'Set exact inside and outside solute concentrations with sliders',
  },
] as const;

export const BIOLOGY_MODEL_ASSUMPTIONS: readonly {
  readonly title: string;
  readonly detail: string;
}[] = [
  {
    title: 'Simplified Passive Transport Model (No Active ATP Pumps)',
    detail:
      'Models passive diffusion (down concentration gradients) and osmosis (water movement across a selectively permeable membrane) without ATP-driven active transport pumps, endocytosis, or membrane electrical potentials.',
  },
  {
    title: 'Idealized Two-Compartment Aqueous System',
    detail:
      'Treats the cell interior and surrounding extracellular bath (3× baseline cell volume) as well-mixed aqueous compartments with conserved total water and solute quantities.',
  },
  {
    title: 'Bounded Elastic Membrane (No Cell Lysis / Bursting)',
    detail:
      'Real animal cells without a cell wall can burst (lyse) in extreme hypotonic fresh water, while plant cells develop rigid cell-wall turgor pressure. This educational model bounds cell volume between 58% and 142% so students can explore reversible swelling and shrinking safely.',
  },
  {
    title: 'Representative Molecular Particles, Not Molecular Dynamics',
    detail:
      'The 2D animated particles illustrate thermal agitation, selective bouncing, and bidirectional crossings at dynamic equilibrium; macroscopic concentrations and fluxes follow continuous transport equations rather than full atomistic physics.',
  },
] as const;

export function getPermeabilityPreset(
  id: MembranePermeabilityId
): MembranePermeabilityPreset {
  return (
    MEMBRANE_PERMEABILITY_PRESETS.find((p) => p.id === id) ||
    MEMBRANE_PERMEABILITY_PRESETS[0]
  );
}

export function getWaterEnvironmentPreset(
  id: WaterEnvironmentPresetId
): WaterEnvironmentPreset {
  return (
    WATER_ENVIRONMENT_PRESETS.find((p) => p.id === id) ||
    WATER_ENVIRONMENT_PRESETS[1]
  );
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

export function sanitizeCellMembraneParams(
  params: CellMembraneParams
): CellMembraneParams {
  return {
    ...params,
    initialInsideSolutePct: clampFinite(
      params.initialInsideSolutePct,
      MIN_SOLUTE_PCT,
      MAX_SOLUTE_PCT,
      3.0
    ),
    initialOutsideSolutePct: clampFinite(
      params.initialOutsideSolutePct,
      MIN_SOLUTE_PCT,
      MAX_SOLUTE_PCT,
      3.0
    ),
    waterPermeability: clampFinite(params.waterPermeability, 0.05, 1.0, 1.0),
    smallSolutePermeability: clampFinite(
      params.smallSolutePermeability,
      0.0,
      1.0,
      0.0
    ),
    largeSolutePermeability: clampFinite(
      params.largeSolutePermeability,
      0.0,
      1.0,
      0.0
    ),
    simulationSpeed: clampFinite(params.simulationSpeed, 0.5, 2.0, 1.0),
  };
}

/**
 * Deterministic seeded PRNG (Mulberry32) so SSR and client initial renders
 * produce identical molecular layouts with zero hydration mismatch.
 */
function nextRand(state: number): {value: number; nextState: number} {
  const s = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return {value, nextState: s >>> 0};
}

function computeCellRadiusPx(cellVolumeRatio: number): number {
  // 2D cross-section radius scales with sqrt of volume ratio
  return BASE_CELL_RADIUS_PX * Math.sqrt(clampFinite(cellVolumeRatio, MIN_CELL_VOLUME, MAX_CELL_VOLUME, 1.0));
}

function createSeededParticles(
  params: CellMembraneParams,
  cellRadiusPx: number,
  seed = 202607
): {particles: CellularParticle[]; rngState: number} {
  let rng = seed;
  const rand = () => {
    const r = nextRand(rng);
    rng = r.nextState;
    return r.value;
  };

  const particles: CellularParticle[] = [];
  let nextId = 1;

  const spawnInside = (kind: ParticleKind, speed: number) => {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * Math.max(24, cellRadiusPx - 18);
    const vAngle = rand() * Math.PI * 2;
    particles.push({
      id: nextId++,
      kind,
      x: CELL_CX + Math.cos(angle) * dist,
      y: CELL_CY + Math.sin(angle) * dist,
      vx: Math.cos(vAngle) * speed,
      vy: Math.sin(vAngle) * speed,
      side: 'inside',
    });
  };

  const spawnOutside = (kind: ParticleKind, speed: number) => {
    const minDist = cellRadiusPx + 20;
    for (let attempt = 0; attempt < 20; attempt++) {
      const x = 32 + rand() * (STAGE_W - 64);
      const y = 32 + rand() * (STAGE_H - 64);
      const d = Math.hypot(x - CELL_CX, y - CELL_CY);
      if (d >= minDist) {
        const vAngle = rand() * Math.PI * 2;
        particles.push({
          id: nextId++,
          kind,
          x,
          y,
          vx: Math.cos(vAngle) * speed,
          vy: Math.sin(vAngle) * speed,
          side: 'outside',
        });
        return;
      }
    }
    const fallbackAngle = rand() * Math.PI * 2;
    const vAngle = rand() * Math.PI * 2;
    particles.push({
      id: nextId++,
      kind,
      x: clampFinite(CELL_CX + Math.cos(fallbackAngle) * (minDist + 24), 28, STAGE_W - 28),
      y: clampFinite(CELL_CY + Math.sin(fallbackAngle) * (minDist + 24), 28, STAGE_H - 28),
      vx: Math.cos(vAngle) * speed,
      vy: Math.sin(vAngle) * speed,
      side: 'outside',
    });
  };

  // Water molecules (more abundant where solute concentration is lower)
  const insideWaterCount = Math.max(
    8,
    Math.round(18 - params.initialInsideSolutePct * 0.8)
  );
  const outsideWaterCount = Math.max(
    14,
    Math.round(32 - params.initialOutsideSolutePct * 1.4)
  );
  for (let i = 0; i < insideWaterCount; i++) spawnInside('water', 44 + rand() * 22);
  for (let i = 0; i < outsideWaterCount; i++) spawnOutside('water', 44 + rand() * 22);

  // Large osmotic solute particles (proportional to inside/outside concentrations)
  const insideSoluteCount = Math.round(params.initialInsideSolutePct * 1.8);
  const outsideSoluteCount = Math.round(params.initialOutsideSolutePct * 2.8);
  for (let i = 0; i < insideSoluteCount; i++) spawnInside('large-solute', 24 + rand() * 14);
  for (let i = 0; i < outsideSoluteCount; i++) spawnOutside('large-solute', 24 + rand() * 14);

  // Small diffusing molecules (e.g., O2) shown when small-solute permeability is active
  if (params.smallSolutePermeability > 0.01) {
    for (let i = 0; i < 3; i++) spawnInside('small-diffusing', 52 + rand() * 20);
    for (let i = 0; i < 14; i++) spawnOutside('small-diffusing', 52 + rand() * 20);
  }

  return {particles, rngState: rng};
}

export function createInitialCellMembraneState(
  rawParams: CellMembraneParams
): CellMembraneState {
  const params = sanitizeCellMembraneParams(rawParams);
  const cellRadiusPx = computeCellRadiusPx(INITIAL_CELL_VOLUME);
  const {particles, rngState} = createSeededParticles(params, cellRadiusPx);

  return {
    elapsedSec: 0,
    cellVolumeRatio: INITIAL_CELL_VOLUME,
    insideSoluteAmount: params.initialInsideSolutePct * INITIAL_CELL_VOLUME,
    outsideSoluteAmount: params.initialOutsideSolutePct * INITIAL_OUTSIDE_VOLUME,
    insideSmallDiffusingAmount:
      INITIAL_SMALL_DIFFUSING_INSIDE_PCT * INITIAL_CELL_VOLUME,
    outsideSmallDiffusingAmount:
      INITIAL_SMALL_DIFFUSING_OUTSIDE_PCT * INITIAL_OUTSIDE_VOLUME,
    cumulativeNetWaterIn: 0,
    cumulativeNetSoluteIn: 0,
    particles,
    rngState,
  };
}

/**
 * Computes instantaneous concentrations, osmotic & diffusion gradients,
 * bidirectional thermal crossing rates, tonicity, and equilibrium flags.
 */
export function computeCellMembraneSnapshot(
  rawParams: CellMembraneParams,
  state: CellMembraneState
): CellMembraneSnapshot {
  const params = sanitizeCellMembraneParams(rawParams);
  const cellVol = clampFinite(
    state.cellVolumeRatio,
    MIN_CELL_VOLUME,
    MAX_CELL_VOLUME,
    INITIAL_CELL_VOLUME
  );
  const outsideVol = Math.max(0.5, TOTAL_SYSTEM_VOLUME - cellVol);

  const insideSolutePct = Math.max(0, state.insideSoluteAmount / cellVol);
  const outsideSolutePct = Math.max(0, state.outsideSoluteAmount / outsideVol);

  const insideSmallDiffusingPct = Math.max(
    0,
    state.insideSmallDiffusingAmount / cellVol
  );
  const outsideSmallDiffusingPct = Math.max(
    0,
    state.outsideSmallDiffusingAmount / outsideVol
  );

  // Relative free water availability (higher solute = lower free water fraction)
  const insideFreeWaterPct = clampFinite(100 - insideSolutePct * 5, 10, 100, 85);
  const outsideFreeWaterPct = clampFinite(100 - outsideSolutePct * 5, 10, 100, 85);

  // Staverman reflection coefficient sigma = 1 - P_solute:
  // Full osmotic pull when solutes are blocked (sigma = 1); diminishes when membrane is freely porous.
  const reflectionSigma = 1 - params.largeSolutePermeability;
  const rawSoluteDiffInMinusOut = insideSolutePct - outsideSolutePct;
  const effectiveOsmoticGradientPct = reflectionSigma * rawSoluteDiffInMinusOut;
  const soluteConcentrationGradientPct = outsideSolutePct - insideSolutePct;
  const smallDiffusingGradientPct =
    outsideSmallDiffusingPct - insideSmallDiffusingPct;

  // Compute instantaneous net water flux (positive = into cell)
  let netWaterFluxPerSec =
    OSMOTIC_RATE_CONST * params.waterPermeability * effectiveOsmoticGradientPct || 0;

  // Apply mechanical boundary damping near elastic membrane limits
  if (cellVol >= MAX_CELL_VOLUME - 0.002 && netWaterFluxPerSec > 0) {
    netWaterFluxPerSec = 0;
  } else if (cellVol <= MIN_CELL_VOLUME + 0.002 && netWaterFluxPerSec < 0) {
    netWaterFluxPerSec = 0;
  }

  // Fick's Law passive solute diffusion fluxes (positive = into cell)
  const netLargeSoluteFluxPerSec =
    LARGE_DIFFUSION_RATE_CONST *
      params.largeSolutePermeability *
      soluteConcentrationGradientPct || 0;

  const netSmallDiffusingFluxPerSec =
    SMALL_DIFFUSION_RATE_CONST *
      params.smallSolutePermeability *
      smallDiffusingGradientPct || 0;

  // Bidirectional random thermal crossing rates (always > 0 whenever water channels open,
  // reinforcing that equilibrium is DYNAMIC, never frozen)
  const baseThermal = 12 * params.waterPermeability;
  const waterInwardThermalRate = Math.max(
    0.5,
    baseThermal * (outsideFreeWaterPct / 100) + Math.max(0, netWaterFluxPerSec * 40)
  );
  const waterOutwardThermalRate = Math.max(
    0.5,
    baseThermal * (insideFreeWaterPct / 100) + Math.max(0, -netWaterFluxPerSec * 40)
  );

  // Classify tonicity of the EXTERNAL solution relative to the cell interior
  let tonicity: TonicityState = 'isotonic';
  if (outsideSolutePct < insideSolutePct - EQUILIBRIUM_CONC_TOL) {
    tonicity = 'hypotonic';
  } else if (outsideSolutePct > insideSolutePct + EQUILIBRIUM_CONC_TOL) {
    tonicity = 'hypertonic';
  }

  let cellStructuralState: CellStructuralState = 'balanced';
  if (cellVol >= 1.08) {
    cellStructuralState = 'swollen';
  } else if (cellVol <= 0.92) {
    cellStructuralState = 'shrunken';
  }

  const isAtOsmoticEquilibrium =
    Math.abs(netWaterFluxPerSec) < EQUILIBRIUM_FLUX_TOL ||
    Math.abs(effectiveOsmoticGradientPct) <= EQUILIBRIUM_CONC_TOL;

  const largeDiffusionDone =
    params.largeSolutePermeability <= 1e-6 ||
    Math.abs(soluteConcentrationGradientPct) <= EQUILIBRIUM_CONC_TOL;
  const smallDiffusionDone =
    params.smallSolutePermeability <= 1e-6 ||
    Math.abs(smallDiffusingGradientPct) <= EQUILIBRIUM_CONC_TOL;
  const isAtDiffusionEquilibrium = largeDiffusionDone && smallDiffusionDone;
  const isAtDynamicEquilibrium =
    isAtOsmoticEquilibrium && isAtDiffusionEquilibrium;

  return {
    insideSolutePct,
    outsideSolutePct,
    insideOsmolarityMOsm: insideSolutePct * MOSM_PER_PCT,
    outsideOsmolarityMOsm: outsideSolutePct * MOSM_PER_PCT,
    insideFreeWaterPct,
    outsideFreeWaterPct,
    insideSmallDiffusingPct,
    outsideSmallDiffusingPct,
    outsideVolumeRatio: outsideVol,
    effectiveOsmoticGradientPct,
    soluteConcentrationGradientPct,
    smallDiffusingGradientPct,
    netWaterFluxPerSec,
    netLargeSoluteFluxPerSec,
    netSmallDiffusingFluxPerSec,
    waterInwardThermalRate,
    waterOutwardThermalRate,
    tonicity,
    cellStructuralState,
    isAtOsmoticEquilibrium,
    isAtDiffusionEquilibrium,
    isAtDynamicEquilibrium,
    cellRadiusPx: computeCellRadiusPx(cellVol),
  };
}

/**
 * Advances the biological compartment concentrations, cell volume, and
 * 2D molecular positions by `dtSec` seconds (sub-stepped for numerical stability
 * while strictly conserving total water volume and total solute amounts).
 */
export function stepCellMembraneState(
  rawParams: CellMembraneParams,
  state: CellMembraneState,
  dtSec: number
): CellMembraneState {
  if (!Number.isFinite(dtSec) || dtSec <= 0) {
    return state;
  }

  const params = sanitizeCellMembraneParams(rawParams);
  const totalDt = Math.min(dtSec * params.simulationSpeed, 2.0);
  const subSteps = Math.max(1, Math.ceil(totalDt / 0.1));
  const h = totalDt / subSteps;

  let cellVol = state.cellVolumeRatio;
  let inSol = state.insideSoluteAmount;
  let outSol = state.outsideSoluteAmount;
  let inSmall = state.insideSmallDiffusingAmount;
  let outSmall = state.outsideSmallDiffusingAmount;
  let cumWater = state.cumulativeNetWaterIn;
  let cumSolute = state.cumulativeNetSoluteIn;
  let elapsed = state.elapsedSec;
  let rng = state.rngState;
  let particles = state.particles.map((p) => ({...p}));

  for (let step = 0; step < subSteps; step++) {
    const snap = computeCellMembraneSnapshot(params, {
      ...state,
      elapsedSec: elapsed,
      cellVolumeRatio: cellVol,
      insideSoluteAmount: inSol,
      outsideSoluteAmount: outSol,
      insideSmallDiffusingAmount: inSmall,
      outsideSmallDiffusingAmount: outSmall,
      cumulativeNetWaterIn: cumWater,
      cumulativeNetSoluteIn: cumSolute,
      particles,
      rngState: rng,
    });

    // 1. Osmotic water transport (strictly bounded within elastic membrane limits)
    const rawDeltaVol = snap.netWaterFluxPerSec * h;
    const nextVol = clampFinite(
      cellVol + rawDeltaVol,
      MIN_CELL_VOLUME,
      MAX_CELL_VOLUME,
      cellVol
    );
    const actualDeltaVol = nextVol - cellVol;
    cellVol = nextVol;
    cumWater += actualDeltaVol;

    // 2. Large solute diffusion (strict mass conservation; 0 when impermeable)
    if (params.largeSolutePermeability > 0) {
      const deltaSol = snap.netLargeSoluteFluxPerSec * h;
      const clampedDeltaSol = clampFinite(deltaSol, -inSol, outSol, 0);
      inSol += clampedDeltaSol;
      outSol -= clampedDeltaSol;
      cumSolute += clampedDeltaSol;
    }

    // 3. Small diffusing solute transport (strict mass conservation)
    if (params.smallSolutePermeability > 0) {
      const deltaSmall = snap.netSmallDiffusingFluxPerSec * h;
      const clampedDeltaSmall = clampFinite(deltaSmall, -inSmall, outSmall, 0);
      inSmall += clampedDeltaSmall;
      outSmall -= clampedDeltaSmall;
    }

    elapsed += h;

    // 4. Advance 2D representative particles with selective membrane interactions
    const radius = computeCellRadiusPx(cellVol);
    const innerBound = Math.max(20, radius - 9);
    const outerBound = radius + 9;

    const rand = () => {
      const r = nextRand(rng);
      rng = r.nextState;
      return r.value;
    };

    particles = particles.map((p) => {
      // Gentle thermal agitation so random motion continues visibly at equilibrium
      const jitterX = (rand() - 0.5) * 14 * h;
      const jitterY = (rand() - 0.5) * 14 * h;
      let vx = clampFinite(p.vx + jitterX, -75, 75, p.vx);
      let vy = clampFinite(p.vy + jitterY, -75, 75, p.vy);

      // Subtle osmotic bias on water particles near the membrane so directional drift is intuitive
      const prevDx = p.x - CELL_CX;
      const prevDy = p.y - CELL_CY;
      const prevDist = Math.hypot(prevDx, prevDy) || 1;
      if (p.kind === 'water' && Math.abs(snap.netWaterFluxPerSec) > EQUILIBRIUM_FLUX_TOL) {
        const radialUnitX = prevDx / prevDist;
        const radialUnitY = prevDy / prevDist;
        const pullSign = snap.netWaterFluxPerSec > 0 ? -1 : 1; // inward when +flux
        const bias = Math.min(18, Math.abs(snap.netWaterFluxPerSec) * 180) * h;
        vx += radialUnitX * pullSign * bias;
        vy += radialUnitY * pullSign * bias;
      }

      let nx = p.x + vx * h;
      let ny = p.y + vy * h;

      // Chamber wall bounce
      if (nx < 20) {
        nx = 20;
        vx = Math.abs(vx);
      } else if (nx > STAGE_W - 20) {
        nx = STAGE_W - 20;
        vx = -Math.abs(vx);
      }
      if (ny < 20) {
        ny = 20;
        vy = Math.abs(vy);
      } else if (ny > STAGE_H - 20) {
        ny = STAGE_H - 20;
        vy = -Math.abs(vy);
      }

      const dx = nx - CELL_CX;
      const dy = ny - CELL_CY;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;

      // Determine membrane permeability probability for this particle kind
      const perm =
        p.kind === 'water'
          ? params.waterPermeability
          : p.kind === 'small-diffusing'
            ? params.smallSolutePermeability
            : params.largeSolutePermeability;

      let side = p.side;

      // Check membrane crossing attempt from inside -> outside
      if (p.side === 'inside' && dist >= innerBound) {
        const allowCross = perm > 0.01 && rand() < perm * 0.65;
        if (allowCross) {
          side = 'outside';
          nx = CELL_CX + ux * (outerBound + 4);
          ny = CELL_CY + uy * (outerBound + 4);
        } else {
          // Elastic bounce back inside membrane (selective barrier!)
          nx = CELL_CX + ux * (innerBound - 2);
          ny = CELL_CY + uy * (innerBound - 2);
          const radialDot = vx * ux + vy * uy;
          if (radialDot > 0) {
            vx -= 2 * radialDot * ux;
            vy -= 2 * radialDot * uy;
          }
        }
      } else if (p.side === 'outside' && dist <= outerBound) {
        const allowCross = perm > 0.01 && rand() < perm * 0.65;
        if (allowCross) {
          side = 'inside';
          nx = CELL_CX + ux * (innerBound - 4);
          ny = CELL_CY + uy * (innerBound - 4);
        } else {
          // Elastic bounce back outside membrane (selective barrier!)
          nx = CELL_CX + ux * (outerBound + 2);
          ny = CELL_CY + uy * (outerBound + 2);
          const radialDot = vx * ux + vy * uy;
          if (radialDot < 0) {
            vx -= 2 * radialDot * ux;
            vy -= 2 * radialDot * uy;
          }
        }
      }

      return {
        ...p,
        x: nx,
        y: ny,
        vx,
        vy,
        side,
      };
    });
  }

  return {
    elapsedSec: elapsed,
    cellVolumeRatio: cellVol,
    insideSoluteAmount: inSol,
    outsideSoluteAmount: outSol,
    insideSmallDiffusingAmount: inSmall,
    outsideSmallDiffusingAmount: outSmall,
    cumulativeNetWaterIn: cumWater,
    cumulativeNetSoluteIn: cumSolute,
    particles,
    rngState: rng,
  };
}
