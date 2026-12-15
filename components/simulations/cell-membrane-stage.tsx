'use client';

/**
 * Genustride Learn — 2D Interactive Cell Membrane, Diffusion & Osmosis Stage (SVG)
 *
 * Renders an organic, domain-authentic microscopy cross-section of a living cell
 * immersed in an extracellular aqueous bath:
 * - Selectively permeable phospholipid bilayer ring that swells smoothly in hypotonic
 *   media, holds balanced form in isotonic media, and gently crenates when shrinking
 * - Embedded Aquaporin water channels (opening scales with water permeability) and
 *   gated solute channels (closed when selectively impermeable, open when porous)
 * - Dual-coded (shape + color) molecular species:
 *   - Water (H₂O): cerulean blue droplets
 *   - Large Osmotic Solutes (Salt / Sugar): warm amber hexagons
 *   - Small Diffusing Molecules (O₂): emerald-teal diamonds
 * - Live directional net-flux arrows vs. equal bidirectional arrows at dynamic equilibrium
 * - 100% deterministic SVG coordinates for zero SSR/client hydration mismatch
 */

import React from 'react';
import type {AgeGroupId} from '@/lib/learning-taxonomy';
import {
  CELL_CX,
  CELL_CY,
  STAGE_H,
  STAGE_W,
  getPermeabilityPreset,
  type CellMembraneParams,
  type CellMembraneSnapshot,
  type CellMembraneState,
} from '@/lib/simulations/cell-membrane-biology';

export interface CellMembraneStageProps {
  tier: AgeGroupId;
  params: CellMembraneParams;
  snapshot: CellMembraneSnapshot;
  state: CellMembraneState;
  showFlowArrows: boolean;
  showLabels: boolean;
  isSimplifiedMode: boolean;
}

function f2(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

/**
 * Generates a smooth closed SVG path for the cell membrane.
 * Smooth circular contour when balanced/swollen; gentle organic scalloping
 * (crenation) when dehydrated/shrunken in hypertonic solutions.
 */
function buildMembranePath(
  radius: number,
  crenationDepth: number,
  segments = 72
): string {
  const pts: string[] = [];
  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const wave =
      crenationDepth > 0.2
        ? Math.sin(theta * 10) * crenationDepth
        : 0;
    const r = radius + wave;
    const x = CELL_CX + Math.cos(theta) * r;
    const y = CELL_CY + Math.sin(theta) * r;
    pts.push(`${i === 0 ? 'M' : 'L'} ${f2(x)} ${f2(y)}`);
  }
  return `${pts.join(' ')} Z`;
}

function buildHexagonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    pts.push(`${f2(cx + Math.cos(a) * r)},${f2(cy + Math.sin(a) * r)}`);
  }
  return pts.join(' ');
}

function buildDiamondPoints(cx: number, cy: number, r: number): string {
  return `${f2(cx)},${f2(cy - r)} ${f2(cx + r)},${f2(cy)} ${f2(cx)},${f2(cy + r)} ${f2(cx - r)},${f2(cy)}`;
}

export function CellMembraneStage({
  tier,
  params,
  snapshot,
  state,
  showFlowArrows,
  showLabels,
  isSimplifiedMode,
}: CellMembraneStageProps) {
  const permPreset = getPermeabilityPreset(params.permeabilityId);
  const radius = snapshot.cellRadiusPx;

  // Subtle organic crenation only when shrunken (< 92% volume) and not in simplified mode
  const shrinkFactor = Math.max(0, (0.94 - state.cellVolumeRatio) / 0.36);
  const crenationDepth = isSimplifiedMode ? 0 : shrinkFactor * 4.5;

  const outerMembranePath = buildMembranePath(radius + 4, crenationDepth);
  const innerMembranePath = buildMembranePath(radius - 4, crenationDepth * 0.75);

  // Subtle extracellular solution background shift from fresh aqua to concentrated warm saline
  const bathWarmth = Math.min(1, snapshot.outsideSolutePct / 10);
  const bathFill =
    bathWarmth < 0.25
      ? '#F0F9FF'
      : bathWarmth < 0.6
        ? '#F4F9F9'
        : '#FEFCE8';

  // Dual-coded tonicity status banner (high WCAG AA contrast)
  const tonicityBanner = (() => {
    if (snapshot.isAtDynamicEquilibrium) {
      return {
        text:
          tier === 'explorer'
            ? 'BALANCED · WATER IN = WATER OUT'
            : 'ISOTONIC · DYNAMIC EQUILIBRIUM',
        color: '#0F766E',
        bg: '#EAF8F7',
      };
    }
    if (snapshot.volumeLimitReached === 'max') {
      return {
        text:
          tier === 'explorer'
            ? 'MAX SIZE (142% LIMIT) · STILL FRESH OUTSIDE'
            : 'HYPOTONIC · MODEL MAX LIMIT (142%)',
        color: '#1D4ED8',
        bg: '#EEF3FF',
      };
    }
    if (snapshot.volumeLimitReached === 'min') {
      return {
        text:
          tier === 'explorer'
            ? 'MIN SIZE (58% LIMIT) · STILL CROWDED OUTSIDE'
            : 'HYPERTONIC · MODEL MIN LIMIT (58%)',
        color: '#B45309',
        bg: '#FEF6EB',
      };
    }
    if (snapshot.tonicity === 'hypotonic') {
      return {
        text:
          tier === 'explorer'
            ? 'FRESH OUTSIDE · WATER ENTERING CELL'
            : 'HYPOTONIC EXTERIOR · NET WATER IN',
        color: '#1D4ED8',
        bg: '#EEF3FF',
      };
    }
    if (snapshot.tonicity === 'hypertonic') {
      return {
        text:
          tier === 'explorer'
            ? 'CROWDED OUTSIDE · WATER LEAVING CELL'
            : 'HYPERTONIC EXTERIOR · NET WATER OUT',
        color: '#B45309',
        bg: '#FEF6EB',
      };
    }
    return {
      text:
        tier === 'explorer'
          ? 'WATER BALANCED · PARTICLES SPREADING'
          : 'ISOTONIC WATER · SOLUTES DIFFUSING',
      color: '#0F766E',
      bg: '#EAF8F7',
    };
  })();

  // Membrane aquaporin water channel angles (4 channels) & selective solute gates (2 gates)
  const aquaporinAnglesDeg = [28, 152, 208, 332];
  const soluteGateAnglesDeg = [90, 270];
  const waterChannelGap = 4 + params.waterPermeability * 5;
  const soluteGateOpen = params.largeSolutePermeability > 0.05;

  // Determine net water arrow direction (distinct from educational volume-limit clamping)
  const waterNetDir: 'in' | 'out' | 'balanced' | 'clamped' =
    snapshot.volumeLimitReached !== 'none'
      ? 'clamped'
      : snapshot.netWaterFluxPerSec > 0.0025
        ? 'in'
        : snapshot.netWaterFluxPerSec < -0.0025
          ? 'out'
          : 'balanced';

  const hasSmallDiffusing = params.smallSolutePermeability > 0.01;
  const soluteDiffusingDir: 'in' | 'out' | 'none' =
    params.largeSolutePermeability > 0.05 &&
    Math.abs(snapshot.netLargeSoluteFluxPerSec) > 0.015
      ? snapshot.netLargeSoluteFluxPerSec > 0
        ? 'in'
        : 'out'
      : hasSmallDiffusing &&
          Math.abs(snapshot.netSmallDiffusingFluxPerSec) > 0.015
        ? snapshot.netSmallDiffusingFluxPerSec > 0
          ? 'in'
          : 'out'
        : 'none';

  // In simplified mode, render a cleaner, calmer subset of particles to keep visual clutter low
  const visibleParticles = isSimplifiedMode
    ? state.particles.filter((_, idx) => idx % 2 === 0)
    : state.particles;

  return (
    <div className="rounded-xl border border-[#E6EBF2] bg-white overflow-hidden">
      {/* Top Microscopy Instrument Bar */}
      <div className="px-4 py-2.5 bg-white border-b border-[#E6EBF2] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#475569]">
          <span className="font-semibold text-[#17243B]">
            2D Cellular Microscopy Chamber
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {tier === 'explorer' ? permPreset.explorerLabel : permPreset.label}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            Cell Size {(state.cellVolumeRatio * 100).toFixed(0)}%
          </span>
        </div>

        <span
          style={{backgroundColor: tonicityBanner.bg, color: tonicityBanner.color}}
          className="px-2.5 py-0.5 rounded-md font-mono text-[11px] font-bold tracking-tight leading-tight max-w-full"
        >
          {tonicityBanner.text}
        </span>
      </div>

      {/* Main Scalable 2D Cellular Environment SVG */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={
            tier === 'explorer'
              ? `2D cell cross-section surrounded by liquid. Status: ${tonicityBanner.text}. Cell size is ${(state.cellVolumeRatio * 100).toFixed(0)} percent of normal. Inside crowding ${snapshot.insideSolutePct.toFixed(1)} percent, outside crowding ${snapshot.outsideSolutePct.toFixed(1)} percent.`
              : `2D cell membrane simulation. Status: ${tonicityBanner.text}. Intracellular solute ${snapshot.insideSolutePct.toFixed(1)}% (${snapshot.insideOsmolarityMOsm.toFixed(0)} mOsm/L), extracellular solute ${snapshot.outsideSolutePct.toFixed(1)}% (${snapshot.outsideOsmolarityMOsm.toFixed(0)} mOsm/L), cell volume ${(state.cellVolumeRatio * 100).toFixed(0)}%, membrane mode ${permPreset.label}.`
          }
        >
          <defs>
            <pattern
              id="bio-microscope-grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="#0F766E"
                strokeOpacity="0.055"
                strokeWidth="1"
              />
            </pattern>

            <radialGradient id="cytoplasm-grad" cx="48%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#F0FDF4" />
              <stop offset="72%" stopColor="#DCFCE7" />
              <stop offset="100%" stopColor="#BBF7D0" />
            </radialGradient>

            <marker
              id="bio-arrow-water"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#0369A1" />
            </marker>

            <marker
              id="bio-arrow-diffusion"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#0F766E" />
            </marker>
          </defs>

          {/* Extracellular Aqueous Bath */}
          <rect x="0" y="0" width={STAGE_W} height={STAGE_H} fill={bathFill} />
          {!isSimplifiedMode && (
            <rect
              x="0"
              y="0"
              width={STAGE_W}
              height={STAGE_H}
              fill="url(#bio-microscope-grid)"
            />
          )}

          {/* Chamber Frame Border */}
          <rect
            x="10"
            y="10"
            width={STAGE_W - 20}
            height={STAGE_H - 20}
            rx="12"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />

          {/* Region Context Labels */}
          {showLabels && (
            <g>
              <text
                x="26"
                y="34"
                fill="#17243B"
                fontSize="13"
                fontWeight="700"
                fontFamily="var(--font-inter), sans-serif"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {tier === 'explorer'
                  ? 'Outside the Cell (Surrounding Water)'
                  : 'Extracellular Fluid (Outside Cell)'}
              </text>
              <text
                x="26"
                y="52"
                fill="#334155"
                fontSize="12"
                fontWeight="600"
                fontFamily="var(--font-mono), monospace"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {tier === 'explorer'
                  ? `Water: ${snapshot.outsideFreeWaterPct.toFixed(1)}% · Solute: ${snapshot.outsideSolutePct.toFixed(1)}%`
                  : tier === 'discoverer'
                    ? `Solute: ${snapshot.outsideSolutePct.toFixed(1)}% · Water: ${snapshot.outsideFreeWaterPct.toFixed(1)}%`
                    : `C_out = ${snapshot.outsideSolutePct.toFixed(2)}% (${snapshot.outsideOsmolarityMOsm.toFixed(0)} mOsm/L)`}
              </text>
            </g>
          )}

          {/* =================================================================
              LIVING CELL CROSS-SECTION & SELECTIVELY PERMEABLE MEMBRANE
             ================================================================= */}
          <g>
            {/* Outer Phospholipid Bilayer Band */}
            <path
              d={outerMembranePath}
              fill="#CCFBF1"
              fillOpacity="0.45"
              stroke="#0F766E"
              strokeWidth="3.5"
            />

            {/* Cytoplasm Interior */}
            <path
              d={innerMembranePath}
              fill="url(#cytoplasm-grad)"
              stroke="#14B8A6"
              strokeWidth="1.75"
              strokeDasharray="6 4"
            />

            {/* Subtle Nucleus & Internal Organelle Context (kept quiet so particles stand out) */}
            <g opacity="0.48">
              <ellipse
                cx={CELL_CX - 14}
                cy={CELL_CY + 14}
                rx={f2(Math.max(22, radius * 0.25))}
                ry={f2(Math.max(17, radius * 0.2))}
                fill="#D1FAE5"
                stroke="#0F766E"
                strokeWidth="1.4"
                strokeDasharray="4 3"
              />
              <circle
                cx={CELL_CX - 18}
                cy={CELL_CY + 12}
                r={f2(Math.max(6, radius * 0.075))}
                fill="#0F766E"
                fillOpacity="0.28"
              />
              {!isSimplifiedMode && (
                <ellipse
                  cx={f2(CELL_CX + radius * 0.32)}
                  cy={f2(CELL_CY - radius * 0.24)}
                  rx="13"
                  ry="6.5"
                  transform={`rotate(-22 ${f2(CELL_CX + radius * 0.32)} ${f2(CELL_CY - radius * 0.24)})`}
                  fill="#E0F2FE"
                  stroke="#0284C7"
                  strokeOpacity="0.45"
                  strokeWidth="1.1"
                />
              )}
            </g>

            {/* Aquaporin Water Channel Proteins (4 symmetrical membrane gates) */}
            {aquaporinAnglesDeg.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const px = CELL_CX + Math.cos(rad) * radius;
              const py = CELL_CY + Math.sin(rad) * radius;
              return (
                <g
                  key={`aqp-${deg}`}
                  transform={`translate(${f2(px)}, ${f2(py)}) rotate(${deg})`}
                >
                  {/* Protein walls flanking water channel pore */}
                  <rect
                    x="-7"
                    y={f2(-waterChannelGap / 2 - 4.5)}
                    width="14"
                    height="4.5"
                    rx="2"
                    fill="#0369A1"
                  />
                  <rect
                    x="-7"
                    y={f2(waterChannelGap / 2)}
                    width="14"
                    height="4.5"
                    rx="2"
                    fill="#0369A1"
                  />
                  {/* Hydrated pore center */}
                  <rect
                    x="-6"
                    y={f2(-waterChannelGap / 2)}
                    width="12"
                    height={f2(waterChannelGap)}
                    fill="#E0F2FE"
                    fillOpacity="0.9"
                  />
                </g>
              );
            })}

            {/* Selective Solute Channels (top & bottom — visibly blocked or open) */}
            {soluteGateAnglesDeg.map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const px = CELL_CX + Math.cos(rad) * radius;
              const py = CELL_CY + Math.sin(rad) * radius;
              return (
                <g
                  key={`solute-gate-${deg}`}
                  transform={`translate(${f2(px)}, ${f2(py)}) rotate(${deg})`}
                >
                  {soluteGateOpen ? (
                    <>
                      <rect x="-7.5" y="-10" width="15" height="4.5" rx="2" fill="#B45309" />
                      <rect x="-7.5" y="5.5" width="15" height="4.5" rx="2" fill="#B45309" />
                      <rect x="-6.5" y="-5.5" width="13" height="11" fill="#FEF3C7" />
                    </>
                  ) : (
                    <>
                      <rect
                        x="-7"
                        y="-7.5"
                        width="14"
                        height="15"
                        rx="3"
                        fill="#CBD5E1"
                        stroke="#475569"
                        strokeWidth="1.2"
                      />
                      <line x1="-3.5" y1="-3.5" x2="3.5" y2="3.5" stroke="#475569" strokeWidth="1.5" />
                      <line x1="3.5" y1="-3.5" x2="-3.5" y2="3.5" stroke="#475569" strokeWidth="1.5" />
                    </>
                  )}
                </g>
              );
            })}

            {/* Inside Cell Label */}
            {showLabels && (
              <g>
                <text
                  x={CELL_CX}
                  y={f2(CELL_CY - radius + 28)}
                  fill="#0F766E"
                  fontSize="12.5"
                  fontWeight="700"
                  fontFamily="var(--font-inter), sans-serif"
                  textAnchor="middle"
                  stroke="#F0FDF4"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                >
                  {tier === 'explorer' ? 'Inside the Cell' : 'Cytoplasm (Inside)'}
                </text>
                <text
                  x={CELL_CX}
                  y={f2(CELL_CY - radius + 44)}
                  fill="#17243B"
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="var(--font-mono), monospace"
                  textAnchor="middle"
                  stroke="#F0FDF4"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                >
                  {tier === 'explorer'
                    ? `Water ${snapshot.insideFreeWaterPct.toFixed(1)}%`
                    : `${snapshot.insideSolutePct.toFixed(1)}% solute`}
                </text>
              </g>
            )}
          </g>

          {/* =================================================================
              MOVING MOLECULAR PARTICLES (WATER, LARGE SOLUTES, SMALL O₂)
             ================================================================= */}
          <g>
            {visibleParticles.map((p) => {
              if (p.kind === 'water') {
                return (
                  <g key={p.id}>
                    <circle
                      cx={f2(p.x)}
                      cy={f2(p.y)}
                      r="4.3"
                      fill="#0284C7"
                      fillOpacity="0.88"
                      stroke="#FFFFFF"
                      strokeWidth="0.9"
                    />
                    <circle
                      cx={f2(p.x - 1.3)}
                      cy={f2(p.y - 1.3)}
                      r="1.1"
                      fill="#FFFFFF"
                      fillOpacity="0.85"
                    />
                  </g>
                );
              }
              if (p.kind === 'large-solute') {
                return (
                  <polygon
                    key={p.id}
                    points={buildHexagonPoints(p.x, p.y, 7.2)}
                    fill="#FEF3C7"
                    stroke="#B45309"
                    strokeWidth="1.75"
                  />
                );
              }
              return (
                <polygon
                  key={p.id}
                  points={buildDiamondPoints(p.x, p.y, 5.2)}
                  fill="#CCFBF1"
                  stroke="#0F766E"
                  strokeWidth="1.5"
                />
              );
            })}
          </g>

          {/* =================================================================
              DIRECTIONAL OSMOSIS & DIFFUSION FLOW ARROWS
             ================================================================= */}
          {showFlowArrows && (
            <g>
              {/* Left & Right Osmotic Water Flow Indicators */}
              {waterNetDir === 'in' && (
                <>
                  <line
                    x1={f2(CELL_CX - radius - 66)}
                    y1={CELL_CY}
                    x2={f2(CELL_CX - radius + 16)}
                    y2={CELL_CY}
                    stroke="#0369A1"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    markerEnd="url(#bio-arrow-water)"
                  />
                  <line
                    x1={f2(CELL_CX + radius + 66)}
                    y1={CELL_CY}
                    x2={f2(CELL_CX + radius - 16)}
                    y2={CELL_CY}
                    stroke="#0369A1"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    markerEnd="url(#bio-arrow-water)"
                  />
                  <text
                    x={f2(Math.max(92, CELL_CX - radius - 74))}
                    y={CELL_CY - 12}
                    fill="#0369A1"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="var(--font-mono), monospace"
                    textAnchor="middle"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                  >
                    {tier === 'explorer' ? 'Water In →' : 'Net Osmosis IN →'}
                  </text>
                </>
              )}

              {waterNetDir === 'out' && (
                <>
                  <line
                    x1={f2(CELL_CX - radius + 16)}
                    y1={CELL_CY}
                    x2={f2(CELL_CX - radius - 66)}
                    y2={CELL_CY}
                    stroke="#0369A1"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    markerEnd="url(#bio-arrow-water)"
                  />
                  <line
                    x1={f2(CELL_CX + radius - 16)}
                    y1={CELL_CY}
                    x2={f2(CELL_CX + radius + 66)}
                    y2={CELL_CY}
                    stroke="#0369A1"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    markerEnd="url(#bio-arrow-water)"
                  />
                  <text
                    x={f2(Math.max(92, CELL_CX - radius - 74))}
                    y={CELL_CY - 12}
                    fill="#0369A1"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="var(--font-mono), monospace"
                    textAnchor="middle"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                  >
                    {tier === 'explorer' ? '← Water Out' : '← Net Osmosis OUT'}
                  </text>
                </>
              )}

              {waterNetDir === 'balanced' && (
                <>
                  {/* Paired equal opposing arrows: dynamic equilibrium! */}
                  <line
                    x1={f2(CELL_CX - radius - 42)}
                    y1={CELL_CY - 8}
                    x2={f2(CELL_CX - radius + 14)}
                    y2={CELL_CY - 8}
                    stroke="#0F766E"
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                    markerEnd="url(#bio-arrow-diffusion)"
                  />
                  <line
                    x1={f2(CELL_CX - radius + 14)}
                    y1={CELL_CY + 8}
                    x2={f2(CELL_CX - radius - 42)}
                    y2={CELL_CY + 8}
                    stroke="#0F766E"
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                    markerEnd="url(#bio-arrow-diffusion)"
                  />
                  <text
                    x={f2(Math.max(100, CELL_CX - radius - 62))}
                    y={CELL_CY - 20}
                    fill="#0F766E"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="var(--font-mono), monospace"
                    textAnchor="middle"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                  >
                    Water In = Out
                  </text>
                </>
              )}

              {waterNetDir === 'clamped' && (
                <text
                  x={f2(Math.max(104, CELL_CX - radius - 72))}
                  y={CELL_CY}
                  fill={snapshot.volumeLimitReached === 'max' ? '#1D4ED8' : '#B45309'}
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="var(--font-mono), monospace"
                  textAnchor="middle"
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                  strokeLinejoin="round"
                  paintOrder="stroke"
                >
                  {snapshot.volumeLimitReached === 'max'
                    ? 'At 142% Model Limit'
                    : 'At 58% Model Limit'}
                </text>
              )}

              {/* Solute / Small-Molecule Diffusion Arrow (Top Membrane Gate) */}
              {soluteDiffusingDir !== 'none' && (
                <g>
                  <line
                    x1={CELL_CX}
                    y1={f2(
                      soluteDiffusingDir === 'in'
                        ? Math.max(28, CELL_CY - radius - 46)
                        : CELL_CY - radius + 10
                    )}
                    x2={CELL_CX}
                    y2={f2(
                      soluteDiffusingDir === 'in'
                        ? CELL_CY - radius + 10
                        : Math.max(28, CELL_CY - radius - 46)
                    )}
                    stroke="#0F766E"
                    strokeWidth="2.6"
                    strokeDasharray="5 3"
                    markerEnd="url(#bio-arrow-diffusion)"
                  />
                  <text
                    x={CELL_CX + 82}
                    y={f2(Math.max(30, CELL_CY - radius - 22))}
                    fill="#0F766E"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="var(--font-mono), monospace"
                    textAnchor="middle"
                    stroke="#FFFFFF"
                    strokeWidth="3.5"
                    strokeLinejoin="round"
                    paintOrder="stroke"
                  >
                    {params.largeSolutePermeability > 0.05
                      ? `Solute Diffusion ${soluteDiffusingDir === 'in' ? 'IN' : 'OUT'}`
                      : `O₂ Diffusion ${soluteDiffusingDir === 'in' ? 'IN' : 'OUT'}`}
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Membrane Structural Callout (Top-Right) */}
          {showLabels && (
            <g>
              <text
                x={STAGE_W - 24}
                y="34"
                fill="#0F766E"
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
                textAnchor="end"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {soluteGateOpen
                  ? 'Solute Pores: OPEN'
                  : 'Large Solute Pores: BLOCKED'}
              </text>
              <text
                x={STAGE_W - 24}
                y="51"
                fill="#0369A1"
                fontSize="11.5"
                fontWeight="600"
                fontFamily="var(--font-mono), monospace"
                textAnchor="end"
                stroke="#FFFFFF"
                strokeWidth="3"
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                Aquaporins: {(params.waterPermeability * 100).toFixed(0)}% open
              </text>
            </g>
          )}

          {/* Microscopy Scale Bar (10 μm) */}
          <g transform={`translate(26, ${STAGE_H - 26})`}>
            <line x1="0" y1="0" x2="64" y2="0" stroke="#475569" strokeWidth="2" />
            <line x1="0" y1="-4" x2="0" y2="4" stroke="#475569" strokeWidth="1.5" />
            <line x1="64" y1="-4" x2="64" y2="4" stroke="#475569" strokeWidth="1.5" />
            <text
              x="32"
              y="-6"
              fill="#334155"
              fontSize="11"
              fontWeight="600"
              fontFamily="var(--font-mono), monospace"
              textAnchor="middle"
              stroke="#FFFFFF"
              strokeWidth="3"
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              10 μm scale
            </text>
          </g>
        </svg>
      </div>

      {/* Dual-Coded Molecular Legend & Live Timer Footer */}
      <div className="px-4 py-2.5 bg-white border-t border-[#E6EBF2] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#475569]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
            <span
              className="w-2.5 h-2.5 rounded-full bg-[#0284C7] inline-block"
              aria-hidden="true"
            />
            <span>Water (H₂O)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
            <span
              className="w-3 h-3 rounded-[2px] bg-[#FEF3C7] border-2 border-[#B45309] inline-block"
              aria-hidden="true"
            />
            <span>
              {tier === 'explorer'
                ? 'Large Dissolved Bits (Salt/Sugar)'
                : 'Large Solute (Salt / Sugar)'}
            </span>
          </span>
          {hasSmallDiffusing && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
              <span
                className="w-2.5 h-2.5 rotate-45 bg-[#CCFBF1] border border-[#0F766E] inline-block"
                aria-hidden="true"
              />
              <span>
                {tier === 'explorer' ? 'Tiny Oxygen (O₂)' : 'Small Diffusing (O₂)'}
              </span>
            </span>
          )}
        </div>

        <div className="font-mono tabular-nums text-[#475569]">
          t = {state.elapsedSec.toFixed(1)} s · Vol = {(state.cellVolumeRatio * 100).toFixed(0)}%
        </div>
      </div>
    </div>
  );
}
