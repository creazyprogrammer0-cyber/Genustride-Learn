'use client';

/**
 * Genustride Learn — 2D Interactive Chemistry Molecular & Thermal Chamber Stage (SVG)
 *
 * Renders a laboratory borosilicate observation vessel with:
 * - Left vertical laboratory thermometer with live column and melting/boiling marks
 * - Sealed chamber containing 36 visually distinguishable polar molecules whose
 *   radius stays STRICTLY CONSTANT across solid, liquid, and gas (heating changes
 *   speed and spacing, never molecule size)
 * - Visible crystalline intermolecular bonds (solid), cohesive sliding fluid +
 *   surface evaporation below 100 °C (liquid), bulk boiling bubbles at 100 °C,
 *   and wide-spaced high-speed colliding molecules (gas)
 * - Interactive bottom heating/cooling plate with directional energy-transfer arrows
 * - Optional live Heating & Cooling Curve (Temperature vs. Total Thermal Energy)
 *   highlighting isothermal latent-heat plateaus
 * - 100% deterministic SVG coordinates for zero SSR/client hydration mismatch
 */

import React from 'react';
import type {AgeGroupId} from '@/lib/learning-taxonomy';
import {
  LIQUID_SURFACE_Y,
  MAX_TEMP_C,
  MIN_TEMP_C,
  MOLECULE_RADIUS_PX,
  STAGE_H,
  STAGE_W,
  VESSEL_BOTTOM,
  VESSEL_HEIGHT,
  VESSEL_LEFT,
  VESSEL_RIGHT,
  VESSEL_TOP,
  VESSEL_WIDTH,
  getCurveSpec,
  getReferenceHeatingCurve,
  type StatesOfMatterParams,
  type StatesOfMatterSnapshot,
  type StatesOfMatterState,
} from '@/lib/simulations/states-of-matter-chemistry';

export interface StatesOfMatterStageProps {
  tier: AgeGroupId;
  params: StatesOfMatterParams;
  snapshot: StatesOfMatterSnapshot;
  state: StatesOfMatterState;
  showBonds: boolean;
  showMotionVectors: boolean;
  showHeatingCurve: boolean;
  isSimplifiedMode: boolean;
}

function f2(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

function fmtTemp(t: number, decimals: 0 | 1): string {
  const safe = Number.isFinite(t) ? t : 0;
  const threshold = decimals === 0 ? 0.5 : 0.05;
  const normalized = Math.abs(safe) < threshold ? 0 : safe;
  return normalized.toFixed(decimals);
}

export function StatesOfMatterStage({
  tier,
  params,
  snapshot,
  state,
  showBonds,
  showMotionVectors,
  showHeatingCurve,
  isSimplifiedMode,
}: StatesOfMatterStageProps) {
  const spec = getCurveSpec(params.pressureRegime);

  // Dual-coded phase & transition status banner (WCAG AA contrast, Tailwind-only)
  const phaseBanner = (() => {
    switch (snapshot.transitionProcess) {
      case 'melting':
        return {
          text:
            tier === 'explorer'
              ? 'MELTING · SOLID → LIQUID (0 °C)'
              : 'PHASE CHANGE · MELTING PLATEAU (0 °C)',
          badgeClass: 'bg-[#EAF8F7] text-[#0F766E]',
        };
      case 'freezing':
        return {
          text:
            tier === 'explorer'
              ? 'FREEZING · LIQUID → SOLID (0 °C)'
              : 'PHASE CHANGE · FREEZING PLATEAU (0 °C)',
          badgeClass: 'bg-[#EEF3FF] text-[#1D4ED8]',
        };
      case 'boiling':
        return {
          text:
            tier === 'explorer'
              ? 'BOILING · LIQUID → GAS (100 °C)'
              : 'BULK BOILING · PLATEAU AT 100 °C',
          badgeClass: 'bg-[#FEF6EB] text-[#B45309]',
        };
      case 'condensing':
        return {
          text:
            tier === 'explorer'
              ? 'CONDENSING · GAS → LIQUID (100 °C)'
              : 'PHASE CHANGE · CONDENSATION (100 °C)',
          badgeClass: 'bg-[#F0F9FF] text-[#0369A1]',
        };
      case 'sublimating':
        return {
          text: 'LOW PRESSURE · SUBLIMATION (SOLID → GAS)',
          badgeClass: 'bg-[#FEF6EB] text-[#B45309]',
        };
      case 'depositing':
        return {
          text: 'LOW PRESSURE · DEPOSITION (GAS → SOLID)',
          badgeClass: 'bg-[#EEF3FF] text-[#1D4ED8]',
        };
      case 'evaporating':
        return {
          text:
            tier === 'explorer'
              ? 'LIQUID · SURFACE EVAPORATION'
              : 'LIQUID · EVAPORATING BELOW BOILING',
          badgeClass: 'bg-[#EAF8F7] text-[#0F766E]',
        };
      default:
        break;
    }

    if (snapshot.dominantPhase === 'solid') {
      return {
        text: tier === 'explorer' ? 'SOLID · VIBRATING IN PLACE' : 'SOLID · ORDERED LATTICE',
        badgeClass: 'bg-[#EEF3FF] text-[#1D4ED8]',
      };
    }
    if (snapshot.dominantPhase === 'liquid') {
      return {
        text: tier === 'explorer' ? 'LIQUID · SLIDING CLOSE TOGETHER' : 'LIQUID · COHESIVE FLOW',
        badgeClass: 'bg-[#EAF8F7] text-[#0F766E]',
      };
    }
    return {
      text: tier === 'explorer' ? 'GAS · FAST & WIDELY SPREAD' : 'GAS · FREE RAPID MOTION',
      badgeClass: 'bg-[#FEF6EB] text-[#B45309]',
    };
  })();

  // Thermometer geometry
  const thermX = 56;
  const thermTop = 86;
  const thermBottom = 326;
  const thermSpan = thermBottom - thermTop;
  const tempNorm = (snapshot.temperatureC - MIN_TEMP_C) / (MAX_TEMP_C - MIN_TEMP_C);
  const mercuryY = thermBottom - Math.max(0, Math.min(1, tempNorm)) * thermSpan;
  const meltTickY =
    thermBottom - ((0 - MIN_TEMP_C) / (MAX_TEMP_C - MIN_TEMP_C)) * thermSpan;
  const boilTickY =
    thermBottom - ((100 - MIN_TEMP_C) / (MAX_TEMP_C - MIN_TEMP_C)) * thermSpan;
  const subTickY =
    thermBottom - ((-10 - MIN_TEMP_C) / (MAX_TEMP_C - MIN_TEMP_C)) * thermSpan;

  const mercuryColor =
    snapshot.temperatureC < 0
      ? '#1D4ED8'
      : snapshot.temperatureC < 100
        ? '#0F766E'
        : '#C2410C';

  // Liquid pool visual backdrop height scales smoothly with liquidFraction
  const liquidPoolHeight =
    snapshot.liquidFraction > 0.02
      ? Math.max(18, (VESSEL_BOTTOM - LIQUID_SURFACE_Y) * snapshot.liquidFraction)
      : 0;
  const liquidTopY = VESSEL_BOTTOM - liquidPoolHeight;

  // Subset in Simplified View for calmer reduced-motion clarity
  const visibleMolecules = isSimplifiedMode
    ? state.molecules.filter((_, idx) => idx % 2 === 0)
    : state.molecules;

  // Build intermolecular bond segments between adjacent solid molecules
  const solidBonds: {x1: number; y1: number; x2: number; y2: number; key: string}[] = [];
  if (showBonds && snapshot.solidFraction > 0.05) {
    const solidMols = visibleMolecules.filter((m) => m.phaseRole === 'solid');
    const maxBondDist = isSimplifiedMode ? 62 : 34;
    for (let i = 0; i < solidMols.length; i++) {
      for (let j = i + 1; j < solidMols.length; j++) {
        const a = solidMols[i];
        const b = solidMols[j];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        if (d <= maxBondDist) {
          solidBonds.push({
            x1: a.x,
            y1: a.y,
            x2: b.x,
            y2: b.y,
            key: `${a.id}-${b.id}`,
          });
        }
      }
    }
  }

  // Deterministic boiling bubble positions throughout the liquid depth (only during bulk boiling at 100 °C)
  // Still shown in Simplified View (at calm static/stepped depths) so reduced-motion users observe bulk boiling!
  const boilingBubbles =
    snapshot.transitionProcess === 'boiling' && liquidPoolHeight > 20
      ? [0.18, 0.34, 0.52, 0.68, 0.82].map((fx, i) => {
          const cycle = isSimplifiedMode
            ? (0.14 + i * 0.18) % 0.92
            : (state.elapsedSec * (0.7 + i * 0.12) + i * 0.23) % 1;
          const bx = VESSEL_LEFT + 34 + fx * (VESSEL_WIDTH - 68);
          const by = VESSEL_BOTTOM - 14 - cycle * Math.max(14, liquidPoolHeight - 20);
          return {cx: bx, cy: by, r: 4.5 + (i % 3) * 1.4, key: `bub-${i}`};
        })
      : [];

  // Heating / cooling curve coordinates (when visible)
  const curveW = 680;
  const curveH = 176;
  const plotL = 56;
  const plotR = 656;
  const plotT = 22;
  const plotB = 140;
  const plotW = plotR - plotL;
  const plotH = plotB - plotT;

  const mapEnergyX = (e: number) =>
    plotL + (Math.max(0, Math.min(spec.eMax, e)) / spec.eMax) * plotW;
  const mapTempY = (t: number) =>
    plotB -
    ((Math.max(MIN_TEMP_C, Math.min(MAX_TEMP_C, t)) - MIN_TEMP_C) /
      (MAX_TEMP_C - MIN_TEMP_C)) *
      plotH;

  const refCurve = getReferenceHeatingCurve(params.pressureRegime);
  const refPolyline = refCurve
    .map((pt) => `${f2(mapEnergyX(pt.energyKJ))},${f2(mapTempY(pt.temperatureC))}`)
    .join(' ');
  const livePolyline = state.heatingCurve
    .map((pt) => `${f2(mapEnergyX(pt.energyKJ))},${f2(mapTempY(pt.temperatureC))}`)
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E6EBF2] bg-white overflow-hidden">
        {/* Top Laboratory Instrument Bar */}
        <div className="px-4 py-2.5 bg-white border-b border-[#E6EBF2] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#475569]">
            <span className="font-semibold text-[#17243B]">
              2D Molecular Thermal Chamber
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {fmtTemp(snapshot.temperatureC, 1)} °C
              {tier === 'innovator' ? ` (${snapshot.temperatureK.toFixed(1)} K)` : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {params.pressureRegime === 'low-pressure'
                ? 'Low Pressure (0.0026 atm)'
                : '1.0 atm'}
            </span>
          </div>

          <span
            className={`px-2.5 py-0.5 rounded-md font-mono text-[11px] font-bold tracking-tight leading-tight max-w-full ${phaseBanner.badgeClass}`}
          >
            {phaseBanner.text}
          </span>
        </div>

        {/* Main Scalable 2D Molecular Vessel SVG */}
        <div className="relative w-full">
          <svg
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label={
              tier === 'explorer'
                ? `2D molecular chamber showing ${snapshot.dominantPhase} particles at ${snapshot.temperatureC.toFixed(0)} degrees Celsius. Status: ${phaseBanner.text}. Thermal plate is set to ${params.thermalMode}.`
                : `2D chemistry molecular chamber at ${snapshot.temperatureC.toFixed(1)} degrees Celsius (${snapshot.temperatureK.toFixed(1)} Kelvin), ${snapshot.thermalEnergyKJ.toFixed(1)} kilojoules per mole total energy. Phase status: ${phaseBanner.text}. Solid ${(snapshot.solidFraction * 100).toFixed(0)}%, liquid ${(snapshot.liquidFraction * 100).toFixed(0)}%, gas ${(snapshot.gasFraction * 100).toFixed(0)}%.`
            }
          >
            <defs>
              <linearGradient id="chem-vessel-bg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="100%" stopColor="#F1F5F9" />
              </linearGradient>
              <linearGradient id="chem-liquid-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#CCFBF1" stopOpacity="0.52" />
                <stop offset="100%" stopColor="#99F6E4" stopOpacity="0.68" />
              </linearGradient>
              <linearGradient id="chem-heater-glow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EA580C" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#EA580C" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="chem-cooler-glow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0.0" />
              </linearGradient>
              <marker
                id="chem-arrow-heat"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#C2410C" />
              </marker>
              <marker
                id="chem-arrow-cool"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#1D4ED8" />
              </marker>
              <marker
                id="chem-arrow-vel"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="4.5"
                markerHeight="4.5"
                orient="auto"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#334155" />
              </marker>
            </defs>

            {/* Clean Lab Backdrop */}
            <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill="#FFFFFF" />

            {/* =================================================================
                LEFT INSTRUMENT: VERTICAL LABORATORY THERMOMETER
               ================================================================= */}
            <g>
              <text
                x={thermX}
                y="36"
                fill="#17243B"
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--font-inter), sans-serif"
                textAnchor="middle"
              >
                Temp
              </text>
              <text
                x={thermX}
                y="54"
                fill={mercuryColor}
                fontSize="12.5"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
                textAnchor="middle"
              >
                {fmtTemp(snapshot.temperatureC, 0)}°C
              </text>

              {/* Glass Stem */}
              <rect
                x={thermX - 9}
                y={thermTop - 8}
                width="18"
                height={thermSpan + 16}
                rx="9"
                fill="#F8FAFC"
                stroke="#94A3B8"
                strokeWidth="1.6"
              />
              {/* Liquid Column */}
              <rect
                x={thermX - 4.5}
                y={f2(mercuryY)}
                width="9"
                height={f2(Math.max(4, thermBottom - mercuryY + 10))}
                rx="4"
                fill={mercuryColor}
              />
              {/* Thermometer Bulb */}
              <circle
                cx={thermX}
                cy={thermBottom + 20}
                r="15"
                fill={mercuryColor}
                stroke="#475569"
                strokeWidth="1.5"
              />
              <circle
                cx={thermX - 4}
                cy={thermBottom + 16}
                r="3.5"
                fill="#FFFFFF"
                fillOpacity="0.45"
              />

              {/* Key Scale Tick Marks */}
              {[140, 100, 0, -40].map((tMark) => {
                const ty =
                  thermBottom -
                  ((tMark - MIN_TEMP_C) / (MAX_TEMP_C - MIN_TEMP_C)) * thermSpan;
                return (
                  <g key={`tick-${tMark}`}>
                    <line
                      x1={thermX + 10}
                      y1={f2(ty)}
                      x2={thermX + 17}
                      y2={f2(ty)}
                      stroke="#64748B"
                      strokeWidth="1.3"
                    />
                    <text
                      x={thermX + 21}
                      y={f2(ty + 3.5)}
                      fill="#475569"
                      fontSize="10.5"
                      fontFamily="var(--font-mono), monospace"
                    >
                      {tMark}°
                    </text>
                  </g>
                );
              })}

              {/* Phase Threshold Callouts on Thermometer */}
              {params.pressureRegime === 'standard' ? (
                <>
                  <line
                    x1={thermX - 14}
                    y1={f2(boilTickY)}
                    x2={thermX - 9}
                    y2={f2(boilTickY)}
                    stroke="#B45309"
                    strokeWidth="2"
                  />
                  <line
                    x1={thermX - 14}
                    y1={f2(meltTickY)}
                    x2={thermX - 9}
                    y2={f2(meltTickY)}
                    stroke="#1D4ED8"
                    strokeWidth="2"
                  />
                </>
              ) : (
                <line
                  x1={thermX - 14}
                  y1={f2(subTickY)}
                  x2={thermX - 9}
                  y2={f2(subTickY)}
                  stroke="#B45309"
                  strokeWidth="2"
                />
              )}
            </g>

            {/* =================================================================
                CENTER FOCAL ANCHOR: BOROSILICATE OBSERVATION CHAMBER
               ================================================================= */}
            <g>
              {/* Top Lid Cap */}
              <rect
                x={VESSEL_LEFT + 90}
                y={VESSEL_TOP - 14}
                width={VESSEL_WIDTH - 180}
                height="14"
                rx="4"
                fill="#E2E8F0"
                stroke="#64748B"
                strokeWidth="1.4"
              />
              <text
                x={VESSEL_LEFT + VESSEL_WIDTH / 2}
                y={VESSEL_TOP - 22}
                fill="#475569"
                fontSize="11"
                fontWeight="600"
                fontFamily="var(--font-mono), monospace"
                textAnchor="middle"
              >
                {params.pressureRegime === 'low-pressure'
                  ? 'Low-Pressure Sealed Chamber (0.0026 atm)'
                  : 'Constant-Pressure Observation Chamber (1.0 atm)'}
              </text>

              {/* Chamber Interior Backdrop */}
              <rect
                x={VESSEL_LEFT}
                y={VESSEL_TOP}
                width={VESSEL_WIDTH}
                height={VESSEL_HEIGHT}
                rx="10"
                fill="url(#chem-vessel-bg)"
              />

              {/* Subtle Thermal Radiance from Base Plate when Heating/Cooling */}
              {params.thermalMode === 'heat' && !isSimplifiedMode && (
                <rect
                  x={VESSEL_LEFT + 2}
                  y={VESSEL_BOTTOM - 56}
                  width={VESSEL_WIDTH - 4}
                  height="54"
                  rx="6"
                  fill="url(#chem-heater-glow)"
                />
              )}
              {params.thermalMode === 'cool' && !isSimplifiedMode && (
                <rect
                  x={VESSEL_LEFT + 2}
                  y={VESSEL_BOTTOM - 56}
                  width={VESSEL_WIDTH - 4}
                  height="54"
                  rx="6"
                  fill="url(#chem-cooler-glow)"
                />
              )}

              {/* Cohesive Liquid Volume Pool + Meniscus Line */}
              {liquidPoolHeight > 0 && (
                <g>
                  <rect
                    x={VESSEL_LEFT + 2}
                    y={f2(liquidTopY)}
                    width={VESSEL_WIDTH - 4}
                    height={f2(liquidPoolHeight - 2)}
                    rx="6"
                    fill="url(#chem-liquid-fill)"
                  />
                  <line
                    x1={VESSEL_LEFT + 4}
                    y1={f2(liquidTopY)}
                    x2={VESSEL_RIGHT - 4}
                    y2={f2(liquidTopY)}
                    stroke="#0F766E"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                    strokeDasharray="6 4"
                  />
                  {snapshot.evaporatingMoleculeCount > 0 && (
                    <text
                      x={VESSEL_RIGHT - 14}
                      y={f2(liquidTopY - 8)}
                      fill="#0F766E"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="var(--font-mono), monospace"
                      textAnchor="end"
                      stroke="#FFFFFF"
                      strokeWidth="3"
                      strokeLinejoin="round"
                      paintOrder="stroke"
                    >
                      Surface Evaporation ({snapshot.evaporatingMoleculeCount} vapor)
                    </text>
                  )}
                </g>
              )}

              {/* Bulk Boiling Vapor Bubbles inside Liquid at 100 °C */}
              {boilingBubbles.map((b) => (
                <circle
                  key={b.key}
                  cx={f2(b.cx)}
                  cy={f2(b.cy)}
                  r={f2(b.r)}
                  fill="#FFFFFF"
                  fillOpacity="0.72"
                  stroke="#0F766E"
                  strokeWidth="1.2"
                />
              ))}

              {/* Intermolecular Crystal Attraction Lines (Solid Phase) */}
              {solidBonds.length > 0 && (
                <g stroke="#2563EB" strokeOpacity="0.34" strokeWidth="1.8" strokeDasharray="3 2">
                  {solidBonds.map((bond) => (
                    <line
                      key={bond.key}
                      x1={f2(bond.x1)}
                      y1={f2(bond.y1)}
                      x2={f2(bond.x2)}
                      y2={f2(bond.y2)}
                    />
                  ))}
                </g>
              )}

              {/* ===============================================================
                  36 POLAR MOLECULES — STRICTLY CONSTANT DIAMETER ACROSS STATES
                 =============================================================== */}
              <g>
                {visibleMolecules.map((m) => {
                  const coreFill =
                    m.phaseRole === 'solid'
                      ? '#1D4ED8'
                      : m.phaseRole === 'liquid'
                        ? '#0F766E'
                        : '#C2410C';
                  const coreStroke =
                    m.phaseRole === 'solid'
                      ? '#DBEAFE'
                      : m.phaseRole === 'liquid'
                        ? '#CCFBF1'
                        : '#FFEDD5';
                  // Two subtle bonded hydrogen lobes (constant 104.5° polar geometry)
                  const h1Angle = m.angleRad + 0.91;
                  const h2Angle = m.angleRad - 0.91;
                  const hOffset = MOLECULE_RADIUS_PX * 0.78;

                  // Optional kinetic motion arrow
                  const speed = Math.hypot(m.vx, m.vy);
                  const vecLen = Math.min(26, speed * 0.16);

                  return (
                    <g key={m.id}>
                      {/* Brief Wall Collision Ring (Gas Collisions) */}
                      {!isSimplifiedMode && m.wallCollisionGlow > 0.1 && (
                        <circle
                          cx={f2(m.x)}
                          cy={f2(m.y)}
                          r={f2(MOLECULE_RADIUS_PX + 5)}
                          fill="none"
                          stroke="#EA580C"
                          strokeOpacity={f2(m.wallCollisionGlow * 0.75)}
                          strokeWidth="1.8"
                        />
                      )}

                      {/* Optional Velocity / Motion Arrow */}
                      {showMotionVectors && speed > 14 && (
                        <line
                          x1={f2(m.x)}
                          y1={f2(m.y)}
                          x2={f2(m.x + (m.vx / speed) * (MOLECULE_RADIUS_PX + vecLen))}
                          y2={f2(m.y + (m.vy / speed) * (MOLECULE_RADIUS_PX + vecLen))}
                          stroke="#334155"
                          strokeOpacity="0.65"
                          strokeWidth="1.4"
                          markerEnd="url(#chem-arrow-vel)"
                        />
                      )}

                      {/* Polar Hydrogen Lobes */}
                      <circle
                        cx={f2(m.x + Math.cos(h1Angle) * hOffset)}
                        cy={f2(m.y + Math.sin(h1Angle) * hOffset)}
                        r="3.2"
                        fill="#FFFFFF"
                        stroke={coreFill}
                        strokeWidth="1.2"
                      />
                      <circle
                        cx={f2(m.x + Math.cos(h2Angle) * hOffset)}
                        cy={f2(m.y + Math.sin(h2Angle) * hOffset)}
                        r="3.2"
                        fill="#FFFFFF"
                        stroke={coreFill}
                        strokeWidth="1.2"
                      />

                      {/* Central Molecule Core (Strictly Constant Radius = 8.5 px) */}
                      <circle
                        cx={f2(m.x)}
                        cy={f2(m.y)}
                        r={f2(MOLECULE_RADIUS_PX * 0.78)}
                        fill={coreFill}
                        stroke={coreStroke}
                        strokeWidth="1.3"
                      />
                      <circle
                        cx={f2(m.x - 2)}
                        cy={f2(m.y - 2)}
                        r="1.8"
                        fill="#FFFFFF"
                        fillOpacity="0.55"
                      />
                    </g>
                  );
                })}
              </g>

              {/* Chamber Glass Border */}
              <rect
                x={VESSEL_LEFT}
                y={VESSEL_TOP}
                width={VESSEL_WIDTH}
                height={VESSEL_HEIGHT}
                rx="10"
                fill="none"
                stroke="#475569"
                strokeWidth="2.4"
              />

              {/* Subtle Glass Highlight */}
              <line
                x1={VESSEL_LEFT + 10}
                y1={VESSEL_TOP + 14}
                x2={VESSEL_LEFT + 10}
                y2={VESSEL_BOTTOM - 16}
                stroke="#FFFFFF"
                strokeOpacity="0.7"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>

            {/* =================================================================
                BOTTOM THERMAL PLATE: HEATER / COOLER / INSULATED BASE
               ================================================================= */}
            <g>
              <rect
                x={VESSEL_LEFT + 18}
                y={VESSEL_BOTTOM + 12}
                width={VESSEL_WIDTH - 36}
                height="32"
                rx="8"
                fill={
                  params.thermalMode === 'heat'
                    ? '#FEF6EB'
                    : params.thermalMode === 'cool'
                      ? '#EEF3FF'
                      : '#F8FAFC'
                }
                stroke={
                  params.thermalMode === 'heat'
                    ? '#C2410C'
                    : params.thermalMode === 'cool'
                      ? '#1D4ED8'
                      : '#CBD5E1'
                }
                strokeWidth="1.8"
              />
              <text
                x={VESSEL_LEFT + VESSEL_WIDTH / 2}
                y={VESSEL_BOTTOM + 32}
                fill={
                  params.thermalMode === 'heat'
                    ? '#9A3412'
                    : params.thermalMode === 'cool'
                      ? '#1E40AF'
                      : '#475569'
                }
                fontSize="11.5"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
                textAnchor="middle"
              >
                {params.thermalMode === 'heat'
                  ? `HEATING PLATE ON (+${params.heatRateKJPerSec.toFixed(1)} kJ/mol·s)`
                  : params.thermalMode === 'cool'
                    ? `COOLING COIL ON (−${params.heatRateKJPerSec.toFixed(1)} kJ/mol·s)`
                    : 'INSULATED BASE (THERMAL ENERGY HELD CONSTANT)'}
              </text>

              {/* Energy Transfer Arrows */}
              {params.thermalMode === 'heat' &&
                [-110, 0, 110].map((dx) => {
                  const ax = VESSEL_LEFT + VESSEL_WIDTH / 2 + dx;
                  return (
                    <line
                      key={`heat-arr-${dx}`}
                      x1={ax}
                      y1={VESSEL_BOTTOM + 10}
                      x2={ax}
                      y2={VESSEL_BOTTOM - 16}
                      stroke="#C2410C"
                      strokeWidth="2.4"
                      markerEnd="url(#chem-arrow-heat)"
                    />
                  );
                })}
              {params.thermalMode === 'cool' &&
                [-110, 0, 110].map((dx) => {
                  const ax = VESSEL_LEFT + VESSEL_WIDTH / 2 + dx;
                  return (
                    <line
                      key={`cool-arr-${dx}`}
                      x1={ax}
                      y1={VESSEL_BOTTOM - 12}
                      x2={ax}
                      y2={VESSEL_BOTTOM + 12}
                      stroke="#1D4ED8"
                      strokeWidth="2.4"
                      markerEnd="url(#chem-arrow-cool)"
                    />
                  );
                })}
            </g>

            {/* =================================================================
                RIGHT INSTRUMENT PANEL: ENERGY, ATTRACTION & SPACING GAUGES
               ================================================================= */}
            <g transform="translate(622, 68)">
              <rect
                x="0"
                y="0"
                width="122"
                height="288"
                rx="10"
                fill="#F8FAFC"
                stroke="#E6EBF2"
                strokeWidth="1.4"
              />

              {/* Gauge 1: Molecular Motion / Kinetic Energy */}
              <text
                x="12"
                y="24"
                fill="#17243B"
                fontSize="11"
                fontWeight="700"
                fontFamily="var(--font-inter), sans-serif"
              >
                {tier === 'explorer' ? 'Particle Speed' : 'Avg. Kinetic E'}
              </text>
              <text
                x="12"
                y="41"
                fill="#C2410C"
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
              >
                {tier === 'explorer'
                  ? `${snapshot.relativeRmsSpeed.toFixed(2)}× speed`
                  : `${snapshot.avgKineticEnergyKJPerMol.toFixed(2)} kJ/mol`}
              </text>
              <rect x="12" y="49" width="98" height="8" rx="4" fill="#E2E8F0" />
              <rect
                x="12"
                y="49"
                width={f2(
                  Math.max(
                    12,
                    Math.min(
                      98,
                      ((snapshot.avgKineticEnergyKJPerMol - 2.4) / 3.0) * 98
                    )
                  )
                )}
                height="8"
                rx="4"
                fill="#EA580C"
              />

              {/* Gauge 2: Intermolecular Attraction */}
              <text
                x="12"
                y="88"
                fill="#17243B"
                fontSize="11"
                fontWeight="700"
                fontFamily="var(--font-inter), sans-serif"
              >
                {tier === 'explorer' ? 'Particle Hold' : 'Attraction'}
              </text>
              <text
                x="12"
                y="105"
                fill="#1D4ED8"
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
              >
                {snapshot.intermolecularAttractionIndex >= 0.8
                  ? 'Strong'
                  : snapshot.intermolecularAttractionIndex >= 0.4
                    ? 'Moderate'
                    : 'Very Weak'}
              </text>
              <rect x="12" y="113" width="98" height="8" rx="4" fill="#E2E8F0" />
              <rect
                x="12"
                y="113"
                width={f2(snapshot.intermolecularAttractionIndex * 98)}
                height="8"
                rx="4"
                fill="#2563EB"
              />

              {/* Gauge 3: Particle Spacing */}
              <text
                x="12"
                y="152"
                fill="#17243B"
                fontSize="11"
                fontWeight="700"
                fontFamily="var(--font-inter), sans-serif"
              >
                {tier === 'explorer' ? 'Space Between' : 'Mean Spacing'}
              </text>
              <text
                x="12"
                y="169"
                fill="#0F766E"
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
              >
                {tier === 'explorer'
                  ? snapshot.dominantPhase === 'gas'
                    ? 'Far Apart'
                    : snapshot.dominantPhase === 'liquid'
                      ? 'Close & Loose'
                      : 'Packed Tight'
                  : `~${snapshot.averageSpacingNm.toFixed(2)} nm`}
              </text>

              {/* Divider */}
              <line x1="12" y1="186" x2="110" y2="186" stroke="#E2E8F0" strokeWidth="1" />

              {/* Gauge 4: Total Thermal Energy vs. Plateau Note */}
              <text
                x="12"
                y="206"
                fill="#17243B"
                fontSize="11"
                fontWeight="700"
                fontFamily="var(--font-inter), sans-serif"
              >
                {tier === 'explorer' ? 'Heat Stored' : 'Total Energy'}
              </text>
              <text
                x="12"
                y="223"
                fill="#17243B"
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
              >
                {snapshot.thermalEnergyKJ.toFixed(1)} kJ/mol
              </text>
              <rect x="12" y="231" width="98" height="8" rx="4" fill="#E2E8F0" />
              <rect
                x="12"
                y="231"
                width={f2((snapshot.thermalEnergyKJ / spec.eMax) * 98)}
                height="8"
                rx="4"
                fill="#0F766E"
              />

              <text
                x="12"
                y="259"
                fill="#475569"
                fontSize="10"
                fontFamily="var(--font-mono), monospace"
              >
                Particle size:
              </text>
              <text
                x="12"
                y="273"
                fill="#0F766E"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
              >
                Always constant
              </text>
            </g>
          </svg>
        </div>

        {/* Dual-Coded Molecular Legend & Live Timer Footer */}
        <div className="px-4 py-2.5 bg-white border-t border-[#E6EBF2] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#475569]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#1D4ED8] inline-block"
                aria-hidden="true"
              />
              <span>Solid Lattice</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#0F766E] inline-block"
                aria-hidden="true"
              />
              <span>Liquid Cluster</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#C2410C] inline-block"
                aria-hidden="true"
              />
              <span>Gas / Vapor</span>
            </span>
          </div>

          <div className="font-mono tabular-nums text-[#475569]">
            t = {state.elapsedSec.toFixed(1)} s · E = {snapshot.thermalEnergyKJ.toFixed(1)} kJ/mol
          </div>
        </div>
      </div>

      {/* =====================================================================
          OPTIONAL LIVE HEATING & COOLING CURVE (DISCOVERER / INNOVATOR)
         ===================================================================== */}
      {showHeatingCurve && (
        <div className="rounded-xl border border-[#E6EBF2] bg-white p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#17243B]">
              Live Heating &amp; Cooling Curve (Temperature vs. Total Thermal Energy)
            </span>
            <span className="font-mono text-[11px] text-[#475569]">
              Flat plateaus = constant T while latent heat changes intermolecular energy
            </span>
          </div>

          <svg
            viewBox={`0 0 ${curveW} ${curveH}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`Heating and cooling curve showing current point at ${snapshot.thermalEnergyKJ.toFixed(1)} kJ/mol and ${snapshot.temperatureC.toFixed(1)} degrees Celsius.`}
          >
            {/* Gridlines & Y-axis labels */}
            {[-40, 0, 50, 100, 140].map((t) => {
              const y = mapTempY(t);
              return (
                <g key={`hc-y-${t}`}>
                  <line
                    x1={plotL}
                    y1={f2(y)}
                    x2={plotR}
                    y2={f2(y)}
                    stroke={t === 0 || t === 100 ? '#CBD5E1' : '#F1F5F9'}
                    strokeWidth="1"
                  />
                  <text
                    x={plotL - 8}
                    y={f2(y + 3.5)}
                    fill="#475569"
                    fontSize="10.5"
                    fontFamily="var(--font-mono), monospace"
                    textAnchor="end"
                  >
                    {t}°C
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line x1={plotL} y1={plotT} x2={plotL} y2={plotB} stroke="#64748B" strokeWidth="1.5" />
            <line x1={plotL} y1={plotB} x2={plotR} y2={plotB} stroke="#64748B" strokeWidth="1.5" />

            {/* Reference Thermodynamic Curve */}
            <polyline
              points={refPolyline}
              fill="none"
              stroke="#94A3B8"
              strokeWidth="2"
              strokeDasharray="5 4"
            />

            {/* Plateau Annotations */}
            {params.pressureRegime === 'standard' ? (
              <>
                <text
                  x={f2(mapEnergyX((spec.eMeltStart + spec.eMeltEnd) * 0.5))}
                  y={f2(mapTempY(0) - 7)}
                  fill="#1D4ED8"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="var(--font-mono), monospace"
                  textAnchor="middle"
                >
                  Melt / Freeze (L_f)
                </text>
                <text
                  x={f2(mapEnergyX((spec.eBoilStart + spec.eBoilEnd) * 0.5))}
                  y={f2(mapTempY(100) - 7)}
                  fill="#B45309"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="var(--font-mono), monospace"
                  textAnchor="middle"
                >
                  Boil / Condense (L_v)
                </text>
              </>
            ) : (
              <text
                x={f2(mapEnergyX((spec.eSubStart + spec.eSubEnd) * 0.5))}
                y={f2(mapTempY(0) - 8)}
                fill="#B45309"
                fontSize="10"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
                textAnchor="middle"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                Sublimation / Deposition at −10 °C (L_sub = {spec.latentSublimationKJ.toFixed(1)} kJ/mol)
              </text>
            )}

            {/* Live Student Trace */}
            {state.heatingCurve.length >= 2 && (
              <polyline
                points={livePolyline}
                fill="none"
                stroke="#0F766E"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Current Thermodynamic Point Marker */}
            <circle
              cx={f2(mapEnergyX(snapshot.thermalEnergyKJ))}
              cy={f2(mapTempY(snapshot.temperatureC))}
              r="5.5"
              fill={mercuryColor}
              stroke="#FFFFFF"
              strokeWidth="2"
            />

            {/* X-axis Label */}
            <text
              x={(plotL + plotR) / 2}
              y={curveH - 8}
              fill="#475569"
              fontSize="11"
              fontWeight="600"
              fontFamily="var(--font-mono), monospace"
              textAnchor="middle"
            >
              Total Thermal Energy Added (kJ/mol) · 0 → {spec.eMax.toFixed(1)}
            </text>
          </svg>
        </div>
      )}
    </div>
  );
}
