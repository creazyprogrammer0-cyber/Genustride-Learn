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

export type VolumeLimitState = 'none' | 'max' | 'min';

export interface CellMembraneSnapshot {
  readonly insideSolutePct: number; // current intracellular large-solute concentration (% w/v)
  readonly outsideSolutePct: number; // current extracellular large-solute concentration (% w/v)
  readonly insideOsmolarityMOsm: number; // idealized scale: 50 mOsm/L per 1% non-electrolyte solute
  readonly outsideOsmolarityMOsm: number;
  readonly insideFreeWaterPct: number; // 100 - insideSolutePct (aqueous water fraction %)
  readonly outsideFreeWaterPct: number; // 100 - outsideSolutePct (aqueous water fraction %)
  readonly insideSmallDiffusingPct: number; // small diffusing molecule concentration inside (%)
  readonly outsideSmallDiffusingPct: number; // small diffusing molecule concentration outside (%)
  readonly outsideVolumeRatio: number;
  readonly reflectionSigma: number; // simplified Staverman reflection coefficient: sigma = 1 - P_s
  readonly effectiveOsmoticGradientPct: number; // sigma * (C_in - C_out); + drives water IN
  readonly soluteConcentrationGradientPct: number; // C_out - C_in; + drives solute diffusion IN
  readonly smallDiffusingGradientPct: number; // C_small_out - C_small_in
  readonly netWaterFluxPerSec: number; // V0 / s (+ into cell, - out of cell)
  readonly netLargeSoluteFluxPerSec: number; // (% * V0) / s (+ into cell, - out of cell; 0 if impermeable)
  readonly netSmallDiffusingFluxPerSec: number; // (% * V0) / s (+ into cell, - out of cell)
  readonly waterInwardThermalRate: number; // relative random water crossings IN (always > 0 if P_w > 0)
  readonly waterOutwardThermalRate: number; // relative random water crossings OUT (always > 0 if P_w > 0)
  readonly tonicity: TonicityState;
  readonly cellStructuralState: CellStructuralState;
  readonly volumeLimitReached: VolumeLimitState;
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

/**
 * Idealized educational conversion factor: 1% w/v = 50 mOsm/L.
 * Corresponds to a non-dissociating organic solute of molar mass 200 g/mol
 * (close to glucose at 180 g/mol ≈ 55.6 mOsm/L per 1% w/v). Dissociating
 * ionic salts such as NaCl yield higher osmolarity per % w/v (~316 mOsm/L per 1%).
 */
export const MOSM_PER_PCT = 50;

const OSMOTIC_RATE_CONST = 0.022; // calibrated so shifts unfold clearly over 5–20 s
const LARGE_DIFFUSION_RATE_CONST = 0.065;
const SMALL_DIFFUSION_RATE_CONST = 0.14;
const EQUILIBRIUM_CONC_TOL = 0.12; // % difference threshold for isotonic/equilibrium classification
const VOLUME_LIMIT_EPS = 1e-4;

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
      'Models passive diffusion (down concentration gradients) and osmosis (net water movement across a selectively permeable membrane) without ATP-driven active transport pumps, endocytosis, or membrane electrical potentials.',
  },
  {
    title: 'Conserved Two-Compartment Volumes, Concentration & Osmolarity Scale',
    detail:
      'Total fluid volume is conserved at 4.0 V₀ (1.0 V₀ baseline cell + 3.0 V₀ extracellular bath). Solute amounts (n = C · V) stay strictly conserved unless you edit concentrations with sliders, so C = n / V updates whenever volume shifts. Osmolarity uses an idealized non-dissociating organic solute scale (1% w/v = 50 mOsm/L, comparable to ~200 g/mol sugar; dissociating salts like NaCl produce higher osmolarity per %).',
  },
  {
    title: 'Simplified Reflection Coefficient (σ = 1 − P_s)',
    detail:
      'Effective osmotic pull is modeled linearly as σ = 1 − P_s: solutes blocked by the membrane (P_s = 0, σ = 1) exert full osmotic pull, whereas freely crossing solutes (P_s → 1, σ → 0) diffuse instead of sustaining osmosis. Real biological membranes exhibit nonlinear selectivity shaped by pore geometry, hydration shells, charge, and specific channel proteins.',
  },
  {
    title: 'Educational Volume Constraints (58%–142%, Not Universal Biological Limits)',
    detail:
      'The 58% minimum and 142% maximum volume caps are educational model boundaries so students can observe reversible swelling and shrinking without cell rupture. Real animal cells lack a rigid wall and can burst (lyse) in extreme hypotonic water, while plant cells develop rigid cell-wall turgor pressure.',
  },
  {
    title: 'Representative Molecular Particles, Not Atomistic Molecular Dynamics',
    detail:
      'The 2D animated molecules illustrate thermal agitation, selective membrane bouncing, and bidirectional crossings at dynamic equilibrium; macroscopic concentrations and fluxes follow continuous compartmental equations rather than full molecular dynamics.',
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

function spawnParticleOnSide(
  id: number,
  kind: ParticleKind,
  side: 'inside' | 'outside',
  cellRadiusPx: number,
  speed: number,
  rand: () => number
): CellularParticle {
  if (side === 'inside') {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * Math.max(24, cellRadiusPx - 18);
    const vAngle = rand() * Math.PI * 2;
    return {
      id,
      kind,
      x: CELL_CX + Math.cos(angle) * dist,
      y: CELL_CY + Math.sin(angle) * dist,
      vx: Math.cos(vAngle) * speed,
      vy: Math.sin(vAngle) * speed,
      side: 'inside',
    };
  }

  const minDist = cellRadiusPx + 20;
  for (let attempt = 0; attempt < 20; attempt++) {
    const x = 32 + rand() * (STAGE_W - 64);
    const y = 32 + rand() * (STAGE_H - 64);
    if (Math.hypot(x - CELL_CX, y - CELL_CY) >= minDist) {
      const vAngle = rand() * Math.PI * 2;
      return {
        id,
        kind,
        x,
        y,
        vx: Math.cos(vAngle) * speed,
        vy: Math.sin(vAngle) * speed,
        side: 'outside',
      };
    }
  }

  const fallbackAngle = rand() * Math.PI * 2;
  const vAngle = rand() * Math.PI * 2;
  return {
    id,
    kind,
    x: clampFinite(
      CELL_CX + Math.cos(fallbackAngle) * (minDist + 24),
      28,
      STAGE_W - 28
    ),
    y: clampFinite(
      CELL_CY + Math.sin(fallbackAngle) * (minDist + 24),
      28,
      STAGE_H - 28
    ),
    vx: Math.cos(vAngle) * speed,
    vy: Math.sin(vAngle) * speed,
    side: 'outside',
  };
}

function desiredSoluteParticleCounts(
  insideSolutePct: number,
  outsideSolutePct: number
): {insideCount: number; outsideCount: number} {
  // Visual count tracks compartment solute concentration clearly (0..18 inside, 0..28 outside)
  return {
    insideCount: Math.max(0, Math.round(insideSolutePct * 1.8)),
    outsideCount: Math.max(0, Math.round(outsideSolutePct * 2.8)),
  };
}

function desiredWaterParticleCounts(
  cellVolumeRatio: number,
  insideFreeWaterPct: number,
  outsideFreeWaterPct: number,
  totalWaterParticles: number
): {insideTarget: number} {
  // Weight visual partition by calculated compartment water volume so swelling visibly draws
  // water particles inside, shrinking visibly moves them outside, and isotonic holds steady.
  const outsideVol = Math.max(0.5, TOTAL_SYSTEM_VOLUME - cellVolumeRatio);
  const insideWaterMass = cellVolumeRatio * (insideFreeWaterPct / 100);
  const outsideWaterMass = outsideVol * (outsideFreeWaterPct / 100);
  const fracInside =
    insideWaterMass / Math.max(1e-6, insideWaterMass + outsideWaterMass);
  // Slight 1.25x visual boost inside the smaller 2D cell circle keeps cytoplasm legible
  const weightedInside =
    (fracInside * 1.25) / (fracInside * 1.25 + (1 - fracInside));
  return {
    insideTarget: Math.round(
      clampFinite(
        weightedInside * totalWaterParticles,
        4,
        totalWaterParticles - 8,
        Math.round(totalWaterParticles * 0.3)
      )
    ),
  };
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

  // Water molecules: fixed total inventory (48) partitioned consistently with initial water volume
  const totalWater = 48;
  const insideFreeWater = 100 - params.initialInsideSolutePct;
  const outsideFreeWater = 100 - params.initialOutsideSolutePct;
  const {insideTarget: insideWaterCount} = desiredWaterParticleCounts(
    INITIAL_CELL_VOLUME,
    insideFreeWater,
    outsideFreeWater,
    totalWater
  );
  const outsideWaterCount = totalWater - insideWaterCount;

  for (let i = 0; i < insideWaterCount; i++) {
    particles.push(
      spawnParticleOnSide(nextId++, 'water', 'inside', cellRadiusPx, 44 + rand() * 22, rand)
    );
  }
  for (let i = 0; i < outsideWaterCount; i++) {
    particles.push(
      spawnParticleOnSide(nextId++, 'water', 'outside', cellRadiusPx, 44 + rand() * 22, rand)
    );
  }

  // Large osmotic solute particles (proportional to inside/outside concentrations)
  const {insideCount: insideSoluteCount, outsideCount: outsideSoluteCount} =
    desiredSoluteParticleCounts(
      params.initialInsideSolutePct,
      params.initialOutsideSolutePct
    );
  for (let i = 0; i < insideSoluteCount; i++) {
    particles.push(
      spawnParticleOnSide(
        nextId++,
        'large-solute',
        'inside',
        cellRadiusPx,
        24 + rand() * 14,
        rand
      )
    );
  }
  for (let i = 0; i < outsideSoluteCount; i++) {
    particles.push(
      spawnParticleOnSide(
        nextId++,
        'large-solute',
        'outside',
        cellRadiusPx,
        24 + rand() * 14,
        rand
      )
    );
  }

  // Small diffusing molecules (e.g., O2) shown when small-solute permeability is active
  if (params.smallSolutePermeability > 0.01) {
    for (let i = 0; i < 3; i++) {
      particles.push(
        spawnParticleOnSide(
          nextId++,
          'small-diffusing',
          'inside',
          cellRadiusPx,
          52 + rand() * 20,
          rand
        )
      );
    }
    for (let i = 0; i < 14; i++) {
      particles.push(
        spawnParticleOnSide(
          nextId++,
          'small-diffusing',
          'outside',
          cellRadiusPx,
          52 + rand() * 20,
          rand
        )
      );
    }
  }

  return {particles, rngState: rng};
}

/**
 * Synchronizes visual solute and small-diffusing particles after a mid-simulation
 * user intervention (e.g. changing inside/outside solute sliders or toggling a
 * small-solute permeability preset) without resetting cell volume or elapsed time.
 */
export function syncParticlesToCompartmentState(
  rawParams: CellMembraneParams,
  state: CellMembraneState
): CellMembraneState {
  const params = sanitizeCellMembraneParams(rawParams);
  const snap = computeCellMembraneSnapshot(params, state);
  const radius = snap.cellRadiusPx;

  let rng = state.rngState;
  const rand = () => {
    const r = nextRand(rng);
    rng = r.nextState;
    return r.value;
  };

  let nextId =
    state.particles.reduce((maxId, p) => Math.max(maxId, p.id), 0) + 1;

  // Preserve water particles as-is; reconcile large-solute counts per side and small-diffusing presence
  const waterParticles = state.particles.filter((p) => p.kind === 'water');
  let insideLarge = state.particles.filter(
    (p) => p.kind === 'large-solute' && p.side === 'inside'
  );
  let outsideLarge = state.particles.filter(
    (p) => p.kind === 'large-solute' && p.side === 'outside'
  );

  const {insideCount: targetInLarge, outsideCount: targetOutLarge} =
    desiredSoluteParticleCounts(snap.insideSolutePct, snap.outsideSolutePct);

  if (insideLarge.length > targetInLarge) {
    insideLarge = insideLarge.slice(0, targetInLarge);
  } else {
    while (insideLarge.length < targetInLarge) {
      insideLarge = [
        ...insideLarge,
        spawnParticleOnSide(
          nextId++,
          'large-solute',
          'inside',
          radius,
          24 + rand() * 14,
          rand
        ),
      ];
    }
  }

  if (outsideLarge.length > targetOutLarge) {
    outsideLarge = outsideLarge.slice(0, targetOutLarge);
  } else {
    while (outsideLarge.length < targetOutLarge) {
      outsideLarge = [
        ...outsideLarge,
        spawnParticleOnSide(
          nextId++,
          'large-solute',
          'outside',
          radius,
          24 + rand() * 14,
          rand
        ),
      ];
    }
  }

  let smallParticles = state.particles.filter((p) => p.kind === 'small-diffusing');
  if (params.smallSolutePermeability <= 0.01) {
    smallParticles = [];
  } else if (smallParticles.length === 0) {
    const totalSmall = 17;
    const totalSmallMass = Math.max(
      1e-6,
      state.insideSmallDiffusingAmount + state.outsideSmallDiffusingAmount
    );
    const insideSmallCount = Math.round(
      clampFinite(
        (state.insideSmallDiffusingAmount / totalSmallMass) * totalSmall * 1.4,
        1,
        totalSmall - 2,
        3
      )
    );
    const outsideSmallCount = totalSmall - insideSmallCount;
    const spawned: CellularParticle[] = [];
    for (let i = 0; i < insideSmallCount; i++) {
      spawned.push(
        spawnParticleOnSide(
          nextId++,
          'small-diffusing',
          'inside',
          radius,
          52 + rand() * 20,
          rand
        )
      );
    }
    for (let i = 0; i < outsideSmallCount; i++) {
      spawned.push(
        spawnParticleOnSide(
          nextId++,
          'small-diffusing',
          'outside',
          radius,
          52 + rand() * 20,
          rand
        )
      );
    }
    smallParticles = spawned;
  }

  return {
    ...state,
    particles: [
      ...waterParticles,
      ...insideLarge,
      ...outsideLarge,
      ...smallParticles,
    ],
    rngState: rng,
  };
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

  // Exact aqueous solvent percentage: solute% + water% = 100%
  const insideFreeWaterPct = clampFinite(100 - insideSolutePct, 0, 100, 97);
  const outsideFreeWaterPct = clampFinite(100 - outsideSolutePct, 0, 100, 97);

  // Simplified Staverman reflection coefficient sigma = 1 - P_solute:
  // Full osmotic pull when solutes are blocked (sigma = 1); diminishes as solute permeability rises.
  const reflectionSigma = clampFinite(1 - params.largeSolutePermeability, 0, 1, 1);
  const rawSoluteDiffInMinusOut = insideSolutePct - outsideSolutePct;
  const effectiveOsmoticGradientPct =
    reflectionSigma * rawSoluteDiffInMinusOut || 0;
  const soluteConcentrationGradientPct = outsideSolutePct - insideSolutePct;
  const smallDiffusingGradientPct =
    outsideSmallDiffusingPct - insideSmallDiffusingPct;

  // Compute instantaneous net water flux (V0 / s; positive = into cell)
  const rawNetWaterFluxPerSec =
    OSMOTIC_RATE_CONST * params.waterPermeability * effectiveOsmoticGradientPct || 0;
  let netWaterFluxPerSec = rawNetWaterFluxPerSec;
  let volumeLimitReached: VolumeLimitState = 'none';

  // Apply educational elastic membrane volume bounds without disguising them as isotonic equilibrium
  if (cellVol >= MAX_CELL_VOLUME - VOLUME_LIMIT_EPS && rawNetWaterFluxPerSec > 0) {
    netWaterFluxPerSec = 0;
    volumeLimitReached = 'max';
  } else if (cellVol <= MIN_CELL_VOLUME + VOLUME_LIMIT_EPS && rawNetWaterFluxPerSec < 0) {
    netWaterFluxPerSec = 0;
    volumeLimitReached = 'min';
  }

  // Fick's Law passive solute diffusion fluxes (% * V0 / s; positive = into cell)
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

  // True osmotic equilibrium requires the effective osmotic gradient itself to vanish
  // (not merely hitting the educational elastic volume boundary)
  const isAtOsmoticEquilibrium =
    Math.abs(effectiveOsmoticGradientPct) <= EQUILIBRIUM_CONC_TOL;

  const largeDiffusionDone =
    params.largeSolutePermeability <= 1e-6 ||
    Math.abs(soluteConcentrationGradientPct) <= EQUILIBRIUM_CONC_TOL;
  const smallDiffusionDone =
    params.smallSolutePermeability <= 1e-6 ||
    Math.abs(smallDiffusingGradientPct) <= EQUILIBRIUM_CONC_TOL;
  const isAtDiffusionEquilibrium = largeDiffusionDone && smallDiffusionDone;
  const isAtDynamicEquilibrium =
    volumeLimitReached === 'none' &&
    isAtOsmoticEquilibrium &&
    isAtDiffusionEquilibrium;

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
    reflectionSigma,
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
    volumeLimitReached,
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

    // 4. Advance 2D representative particles with area-compensated selective membrane crossings
    // so visual populations track calculated osmotic & diffusion fluxes instead of draining into
    // the geometrically larger outer SVG bath.
    const radius = computeCellRadiusPx(cellVol);
    const innerBound = Math.max(20, radius - 9);
    const outerBound = radius + 9;

    const postOutsideVol = Math.max(0.5, TOTAL_SYSTEM_VOLUME - cellVol);
    const postInSolPct = Math.max(0, inSol / cellVol);
    const postOutSolPct = Math.max(0, outSol / postOutsideVol);
    const postInWaterPct = clampFinite(100 - postInSolPct, 0, 100, 97);
    const postOutWaterPct = clampFinite(100 - postOutSolPct, 0, 100, 97);

    const totalWaterCount = particles.filter((p) => p.kind === 'water').length;
    const totalLargeCount = particles.filter((p) => p.kind === 'large-solute').length;
    const totalSmallCount = particles.filter((p) => p.kind === 'small-diffusing').length;

    let curWaterIn = particles.filter((p) => p.kind === 'water' && p.side === 'inside').length;
    let curLargeIn = particles.filter((p) => p.kind === 'large-solute' && p.side === 'inside').length;
    let curSmallIn = particles.filter((p) => p.kind === 'small-diffusing' && p.side === 'inside').length;

    const targetWaterIn =
      totalWaterCount > 0
        ? desiredWaterParticleCounts(
            cellVol,
            postInWaterPct,
            postOutWaterPct,
            totalWaterCount
          ).insideTarget
        : 0;

    // For permeable solutes, target inside share tracks the calculated concentration ratio
    // weighted by the visual count scale (1.8 inside vs 2.8 outside)
    const largeWeightedIn = postInSolPct * 1.8;
    const largeWeightedOut = postOutSolPct * 2.8;
    const targetLargeIn =
      totalLargeCount > 0 && largeWeightedIn + largeWeightedOut > 1e-6
        ? Math.round(
            (largeWeightedIn / (largeWeightedIn + largeWeightedOut)) *
              totalLargeCount
          )
        : curLargeIn;

    const postInSmallPct = Math.max(0, inSmall / cellVol);
    const postOutSmallPct = Math.max(0, outSmall / postOutsideVol);
    const smallWeightedIn = postInSmallPct * 1.8;
    const smallWeightedOut = postOutSmallPct * 2.8;
    const targetSmallIn =
      totalSmallCount > 0 && smallWeightedIn + smallWeightedOut > 1e-6
        ? Math.round(
            (smallWeightedIn / (smallWeightedIn + smallWeightedOut)) *
              totalSmallCount
          )
        : curSmallIn;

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

      // Subtle radial drift bias on permeable species when a net gradient exists
      const prevDx = p.x - CELL_CX;
      const prevDy = p.y - CELL_CY;
      const prevDist = Math.hypot(prevDx, prevDy) || 1;
      const radialUnitX = prevDx / prevDist;
      const radialUnitY = prevDy / prevDist;

      if (p.kind === 'water' && Math.abs(snap.netWaterFluxPerSec) > 0.0025) {
        const pullSign = snap.netWaterFluxPerSec > 0 ? -1 : 1; // inward when +flux
        const bias = Math.min(18, Math.abs(snap.netWaterFluxPerSec) * 180) * h;
        vx += radialUnitX * pullSign * bias;
        vy += radialUnitY * pullSign * bias;
      } else if (
        p.kind === 'large-solute' &&
        params.largeSolutePermeability > 0.01 &&
        Math.abs(snap.netLargeSoluteFluxPerSec) > 0.015
      ) {
        const pullSign = snap.netLargeSoluteFluxPerSec > 0 ? -1 : 1;
        const bias = Math.min(12, Math.abs(snap.netLargeSoluteFluxPerSec) * 45) * h;
        vx += radialUnitX * pullSign * bias;
        vy += radialUnitY * pullSign * bias;
      } else if (
        p.kind === 'small-diffusing' &&
        params.smallSolutePermeability > 0.01 &&
        Math.abs(snap.netSmallDiffusingFluxPerSec) > 0.015
      ) {
        const pullSign = snap.netSmallDiffusingFluxPerSec > 0 ? -1 : 1;
        const bias = Math.min(14, Math.abs(snap.netSmallDiffusingFluxPerSec) * 35) * h;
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

      // Determine membrane permeability and target balance for this particle kind
      const perm =
        p.kind === 'water'
          ? params.waterPermeability
          : p.kind === 'small-diffusing'
            ? params.smallSolutePermeability
            : params.largeSolutePermeability;

      const curCount =
        p.kind === 'water'
          ? curWaterIn
          : p.kind === 'small-diffusing'
            ? curSmallIn
            : curLargeIn;
      const targetCount =
        p.kind === 'water'
          ? targetWaterIn
          : p.kind === 'small-diffusing'
            ? targetSmallIn
            : targetLargeIn;
      const excessInside = curCount - targetCount;

      let side = p.side;

      // Check membrane crossing attempt from inside -> outside
      if (p.side === 'inside' && dist >= innerBound) {
        let allowCross = false;
        if (perm > 0.01) {
          // Area-compensated base outward probability keeps bidirectional crossings active
          // at equilibrium without draining the smaller inner circle into the larger outer bath.
          const pOut =
            excessInside > 0
              ? Math.min(0.95, perm * (0.28 + 0.16 * excessInside))
              : excessInside < 0
                ? perm * 0.04
                : perm * 0.22;
          allowCross = rand() < pOut;
        }
        if (allowCross) {
          side = 'outside';
          if (p.kind === 'water') curWaterIn -= 1;
          else if (p.kind === 'small-diffusing') curSmallIn -= 1;
          else curLargeIn -= 1;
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
        let allowCross = false;
        if (perm > 0.01) {
          const deficitInside = targetCount - curCount;
          const pIn =
            deficitInside > 0
              ? Math.min(0.98, perm * (0.68 + 0.15 * deficitInside))
              : deficitInside < 0
                ? perm * 0.08
                : perm * 0.62;
          allowCross = rand() < pIn;
        }
        if (allowCross) {
          side = 'inside';
          if (p.kind === 'water') curWaterIn += 1;
          else if (p.kind === 'small-diffusing') curSmallIn += 1;
          else curLargeIn += 1;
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
