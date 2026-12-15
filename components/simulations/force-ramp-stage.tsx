'use client';

/**
 * Genustride Learn — 2D Interactive Inclined-Plane Physics Stage (SVG)
 *
 * Renders:
 * - Architectural laboratory drafting grid & ground reference baseline
 * - Dynamic inclined ramp (0°–60°) with protractor arc & 0 m–10 m distance ticks
 * - Surface-specific friction texture strip (Ice, Smooth Wood, Dry Wood, Rough Grip, Custom)
 * - Mass-scaled sliding block with live contact highlight & motion trail markers
 * - Age-calibrated, physically proportional force vectors:
 *   - Explorer: Gravity (Down), Downhill Pull, Friction (Holding Back)
 *   - Discoverer: Weight (F_g), Normal (N), Friction (f), Net Force (F_net)
 *   - Innovator: Full orthogonal decomposition (F_g, F∥ = mg sin θ, F⊥ = mg cos θ, N, f_s/f_k, F_net)
 *
 * 100% deterministic SVG geometry so SSR and client hydration match identically.
 */

import React from 'react';
import type {AgeGroupId} from '@/lib/learning-taxonomy';
import {
  RAMP_LENGTH_M,
  getSurfacePreset,
  type ForceRampMotionState,
  type ForceRampParams,
  type ForceRampPhysicsSnapshot,
} from '@/lib/simulations/force-ramp-physics';

export interface ForceRampStageProps {
  tier: AgeGroupId;
  params: ForceRampParams;
  snapshot: ForceRampPhysicsSnapshot;
  motion: ForceRampMotionState;
  showForceVectors: boolean;
  showComponents: boolean;
  isSimplifiedMode: boolean;
}

const VIEW_W = 760;
const VIEW_H = 472;
const GROUND_Y = 356;
const HINGE_X = 610;
const HINGE_Y = GROUND_Y;
const RAMP_PX = 345;

function f2(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

interface VectorArrowProps {
  x1: number;
  y1: number;
  dx: number;
  dy: number;
  color: string;
  markerId: string;
  label: string;
  labelDx?: number;
  labelDy?: number;
  dashed?: boolean;
  strokeWidth?: number;
}

function VectorArrow({
  x1,
  y1,
  dx,
  dy,
  color,
  markerId,
  label,
  labelDx = 0,
  labelDy = 0,
  dashed = false,
  strokeWidth = 2.6,
}: VectorArrowProps) {
  const len = Math.hypot(dx, dy);
  if (len < 6) return null;

  const x2 = x1 + dx;
  const y2 = y1 + dy;
  const lx = Math.min(VIEW_W - 44, Math.max(44, x2 + labelDx));
  const ly = Math.min(VIEW_H - 12, Math.max(18, y2 + labelDy));

  return (
    <g>
      <line
        x1={f2(x1)}
        y1={f2(y1)}
        x2={f2(x2)}
        y2={f2(y2)}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={dashed ? '5 4' : undefined}
        strokeLinecap="round"
        markerEnd={`url(#${markerId})`}
      />
      <text
        x={f2(lx)}
        y={f2(ly)}
        fill={color}
        fontSize="11.5"
        fontWeight="700"
        fontFamily="var(--font-mono), monospace"
        textAnchor="middle"
      >
        {label}
      </text>
    </g>
  );
}

export function ForceRampStage({
  tier,
  params,
  snapshot,
  motion,
  showForceVectors,
  showComponents,
  isSimplifiedMode,
}: ForceRampStageProps) {
  const surface = getSurfacePreset(params.surfaceId);
  const rad = snapshot.angleRad;
  const cosT = Math.cos(rad);
  const sinT = Math.sin(rad);

  // Unit vectors: u points down-ramp from top to hinge; n points perpendicular outward from ramp surface
  const ux = cosT;
  const uy = sinT;
  const nx = sinT;
  const ny = -cosT;

  const topX = HINGE_X - RAMP_PX * cosT;
  const topY = HINGE_Y - RAMP_PX * sinT;

  // Block dimensions scale gently with mass so heavier loads feel visibly substantial
  const massNorm = Math.min(Math.max((params.massKg - 0.5) / 19.5, 0), 1);
  const blockW = 48 + massNorm * 18;
  const blockH = 34 + massNorm * 12;

  // Map 0..10 m cleanly along the ramp surface without overhanging either end
  const usableStartPx = blockW / 2 + 10;
  const usableEndPx = RAMP_PX - blockW / 2 - 12;
  const posRatio = Math.min(Math.max(motion.positionM / RAMP_LENGTH_M, 0), 1);
  const distAlongRampPx = usableStartPx + posRatio * (usableEndPx - usableStartPx);

  const contactX = topX + distAlongRampPx * ux;
  const contactY = topY + distAlongRampPx * uy;
  const cx = contactX + (blockH / 2) * nx;
  const cy = contactY + (blockH / 2) * ny;

  // Proportional vector length mapping (capped cleanly within viewport)
  const refForceN = Math.max(snapshot.weightN, 25);
  const scaleForcePx = (forceN: number) => {
    const absF = Math.abs(forceN);
    if (absF < 0.05) return 0;
    return Math.min(108, Math.max(20, (absF / refForceN) * 96));
  };

  const weightLen = scaleForcePx(snapshot.weightN);
  const normalLen = scaleForcePx(snapshot.normalForceN);
  const parallelLen = scaleForcePx(snapshot.gravityParallelN);
  const perpLen = scaleForcePx(snapshot.gravityPerpendicularN);
  const frictionLen = scaleForcePx(snapshot.activeFrictionN);
  const netLen = scaleForcePx(snapshot.netForceN);

  // Protractor angle arc near hinge (when angle > 2 deg)
  const arcRadius = 56;
  const arcStartX = HINGE_X - arcRadius;
  const arcStartY = HINGE_Y;
  const arcEndX = HINGE_X - arcRadius * cosT;
  const arcEndY = HINGE_Y - arcRadius * sinT;
  const arcLabelX = HINGE_X - (arcRadius + 24) * Math.cos(rad / 2);
  const arcLabelY = HINGE_Y - (arcRadius + 20) * Math.sin(rad / 2) + 4;

  // Distance tick marks every 2 m along the ramp (0 m, 2 m, 4 m, 6 m, 8 m, 10 m)
  const distanceTicks = [0, 2, 4, 6, 8, 10].map((meters) => {
    const ratio = meters / RAMP_LENGTH_M;
    const px = usableStartPx + ratio * (usableEndPx - usableStartPx);
    const sx = topX + px * ux;
    const sy = topY + px * uy;
    const tx = sx - 8 * nx;
    const ty = sy - 8 * ny;
    const lx = sx - 20 * nx;
    const ly = sy - 20 * ny;
    return {meters, sx, sy, tx, ty, lx, ly};
  });

  // Surface friction teeth/grain indicators rendered along ramp top edge
  const grainSpacing =
    surface.roughnessLevel === 'very-smooth'
      ? 0
      : surface.roughnessLevel === 'smooth'
        ? 26
        : surface.roughnessLevel === 'medium'
          ? 16
          : 10;

  const surfaceTeeth: {x1: number; y1: number; x2: number; y2: number}[] = [];
  if (grainSpacing > 0 && !isSimplifiedMode) {
    const toothHeight =
      surface.roughnessLevel === 'rough'
        ? 5.5
        : surface.roughnessLevel === 'medium'
          ? 3.8
          : 2.5;
    for (let d = 14; d < RAMP_PX - 14; d += grainSpacing) {
      const bx = topX + d * ux;
      const by = topY + d * uy;
      surfaceTeeth.push({
        x1: bx,
        y1: by,
        x2: bx + toothHeight * nx - 2 * ux,
        y2: by + toothHeight * ny - 2 * uy,
      });
    }
  }

  // Motion regime label (dual-coded text + color, never hue-only)
  const regimeBanner = (() => {
    switch (snapshot.regime) {
      case 'flat-at-rest':
        return {text: 'LEVEL · AT REST', color: '#475569', bg: '#F1F5F9'};
      case 'resting-static':
        return {
          text: tier === 'explorer' ? 'HELD STILL BY FRICTION' : 'STATIC EQUILIBRIUM (F_net = 0)',
          color: '#0F766E',
          bg: '#EAF8F7',
        };
      case 'sliding-accelerating':
        return {
          text: tier === 'explorer' ? 'SLIDING DOWN & SPEEDING UP' : 'ACCELERATING DOWNHILL',
          color: '#1D4ED8',
          bg: '#EEF3FF',
        };
      case 'sliding-constant':
        return {text: 'SLIDING AT CONSTANT SPEED', color: '#0F766E', bg: '#EAF8F7'};
      case 'sliding-decelerating':
        return {text: 'SLOWING DOWN (FRICTION > PULL)', color: '#B45309', bg: '#FEF6EB'};
      case 'reached-bottom':
        return {text: 'REACHED BOTTOM STOP (10.0 m)', color: '#17243B', bg: '#E2E8F0'};
    }
  })();

  const netSign = snapshot.netForceN >= 0 ? 1 : -1;

  // Offset Net Force vector cleanly above block so it never overlaps Normal or Gravity
  const netOriginX = cx + (blockH / 2 + 18) * nx;
  const netOriginY = cy + (blockH / 2 + 18) * ny;

  return (
    <div className="rounded-xl border border-[#E6EBF2] bg-[#FAF9F6] overflow-hidden">
      {/* Top Instrument Status Header inside Lab Canvas */}
      <div className="px-4 py-2.5 bg-white border-b border-[#E6EBF2] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#64748B]">
          <span className="font-semibold text-[#17243B]">
            2D Inclined Plane Workbench
          </span>
          <span aria-hidden="true">·</span>
          <span>{tier === 'explorer' ? surface.explorerLabel : surface.label}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">θ = {params.angleDeg}°</span>
          {tier === 'innovator' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                θ_c = {snapshot.criticalSlipAngleDeg.toFixed(1)}°
              </span>
            </>
          )}
        </div>

        <span
          style={{backgroundColor: regimeBanner.bg, color: regimeBanner.color}}
          className="px-2.5 py-0.5 rounded-md font-mono text-[11px] font-bold tracking-tight whitespace-nowrap"
        >
          {regimeBanner.text}
        </span>
      </div>

      {/* Main Scalable 2D Physics SVG Canvas */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label={
            tier === 'explorer'
              ? `2D inclined plane at ${params.angleDeg} degrees with a ${params.massKg.toFixed(1)} kg block on ${surface.explorerLabel} at ${motion.positionM.toFixed(1)} of 10 meters. Status: ${regimeBanner.text}. Speed: ${motion.velocityMs.toFixed(1)} meters per second.`
              : `2D inclined plane at ${params.angleDeg} degrees with a ${params.massKg.toFixed(1)} kg block on ${surface.label} at ${motion.positionM.toFixed(1)} of 10 meters. Status: ${regimeBanner.text}. Downhill pull ${snapshot.gravityParallelN.toFixed(1)} N, friction ${snapshot.activeFrictionN.toFixed(1)} N, net force ${snapshot.netForceN.toFixed(1)} N, speed ${motion.velocityMs.toFixed(2)} m/s.`
          }
        >
          <defs>
            {/* Subtle scientific drafting grid */}
            <pattern
              id="ramp-lab-grid"
              width="32"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#17243B"
                strokeOpacity="0.05"
                strokeWidth="1"
              />
            </pattern>

            {/* Arrowhead markers for each physical force */}
            <marker
              id="arrow-gravity"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#DC2626" />
            </marker>
            <marker
              id="arrow-normal"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#0F766E" />
            </marker>
            <marker
              id="arrow-friction"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#B45309" />
            </marker>
            <marker
              id="arrow-net"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#315BE8" />
            </marker>
            <marker
              id="arrow-component"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#991B1B" />
            </marker>
          </defs>

          {/* Drafting Canvas Backdrop */}
          <rect x="0" y="0" width={VIEW_W} height={VIEW_H} fill="#FAF9F6" />
          {!isSimplifiedMode && (
            <rect
              x="0"
              y="0"
              width={VIEW_W}
              height={GROUND_Y}
              fill="url(#ramp-lab-grid)"
            />
          )}

          {/* Ground Lab Bench Surface */}
          <rect
            x="0"
            y={GROUND_Y}
            width={VIEW_W}
            height={VIEW_H - GROUND_Y}
            fill="#F1F5F9"
          />
          <line
            x1="0"
            y1={GROUND_Y}
            x2={VIEW_W}
            y2={GROUND_Y}
            stroke="#94A3B8"
            strokeWidth="2"
          />

          {/* Ramp Structural Wedge Triangle (when angle > 0) */}
          {params.angleDeg > 0 && (
            <polygon
              points={`${f2(topX)},${f2(topY)} ${f2(HINGE_X)},${f2(HINGE_Y)} ${f2(topX)},${f2(GROUND_Y)}`}
              fill="#FFFFFF"
              fillOpacity="0.82"
              stroke="#CBD5E1"
              strokeWidth="1.5"
            />
          )}

          {/* Height Support Strut (vertical leg at top of ramp) */}
          {params.angleDeg > 2 && (
            <g>
              <line
                x1={f2(topX)}
                y1={f2(topY)}
                x2={f2(topX)}
                y2={f2(GROUND_Y)}
                stroke="#94A3B8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text
                x={f2(topX - 10)}
                y={f2((topY + GROUND_Y) / 2)}
                fill="#64748B"
                fontSize="10.5"
                fontFamily="var(--font-mono), monospace"
                textAnchor="end"
              >
                h = {(RAMP_LENGTH_M * sinT).toFixed(1)} m
              </text>
            </g>
          )}

          {/* Protractor Angle Arc */}
          {params.angleDeg > 2 && (
            <g>
              <path
                d={`M ${f2(arcStartX)} ${f2(arcStartY)} A ${arcRadius} ${arcRadius} 0 0 1 ${f2(arcEndX)} ${f2(arcEndY)}`}
                fill="none"
                stroke="#315BE8"
                strokeWidth="1.75"
              />
              <text
                x={f2(arcLabelX)}
                y={f2(arcLabelY)}
                fill="#315BE8"
                fontSize="12"
                fontWeight="700"
                fontFamily="var(--font-mono), monospace"
                textAnchor="middle"
              >
                {params.angleDeg}°
              </text>
            </g>
          )}

          {/* Ramp Surface Plank */}
          <g>
            <line
              x1={f2(topX)}
              y1={f2(topY)}
              x2={f2(HINGE_X)}
              y2={f2(HINGE_Y)}
              stroke={surface.surfaceColor}
              strokeWidth="12"
              strokeLinecap="round"
            />
            <line
              x1={f2(topX)}
              y1={f2(topY)}
              x2={f2(HINGE_X)}
              y2={f2(HINGE_Y)}
              stroke={surface.textureColor}
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            {/* Surface roughness visual markers along ramp */}
            {surfaceTeeth.map((tooth, idx) => (
              <line
                key={idx}
                x1={f2(tooth.x1)}
                y1={f2(tooth.y1)}
                x2={f2(tooth.x2)}
                y2={f2(tooth.y2)}
                stroke={surface.textureColor}
                strokeWidth="1.35"
                strokeOpacity="0.65"
              />
            ))}

            {/* Ice sheen highlight for very-smooth surface */}
            {surface.roughnessLevel === 'very-smooth' && (
              <line
                x1={f2(topX + 12 * ux + 2.5 * nx)}
                y1={f2(topY + 12 * uy + 2.5 * ny)}
                x2={f2(HINGE_X - 12 * ux + 2.5 * nx)}
                y2={f2(HINGE_Y - 12 * uy + 2.5 * ny)}
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeOpacity="0.9"
                strokeDasharray="16 10"
              />
            )}
          </g>

          {/* Meter Distance Ticks along the Ramp (0 m to 10 m) */}
          {distanceTicks.map((tick) => (
            <g key={tick.meters}>
              <line
                x1={f2(tick.sx)}
                y1={f2(tick.sy)}
                x2={f2(tick.tx)}
                y2={f2(tick.ty)}
                stroke="#64748B"
                strokeWidth="1.2"
              />
              <text
                x={f2(tick.lx)}
                y={f2(tick.ly + 3)}
                fill="#64748B"
                fontSize="9.5"
                fontFamily="var(--font-mono), monospace"
                textAnchor="middle"
              >
                {tick.meters}m
              </text>
            </g>
          ))}

          {/* Bottom Ramp Bumper Stop at 10 m */}
          <g
            transform={`translate(${f2(HINGE_X)}, ${f2(HINGE_Y)}) rotate(${f2(params.angleDeg)})`}
          >
            <rect
              x="-6"
              y="-18"
              width="8"
              height="18"
              rx="2"
              fill="#17243B"
            />
          </g>

          {/* Pivot Hinge Pin */}
          <circle
            cx={HINGE_X}
            cy={HINGE_Y}
            r="6"
            fill="#FFFFFF"
            stroke="#17243B"
            strokeWidth="2.2"
          />

          {/* Motion Trail Dots behind block when actively moving (suppressed in simplified mode or once stopped at bottom) */}
          {!isSimplifiedMode && !motion.reachedBottom && motion.velocityMs > 0.1 && (
            <g opacity="0.55">
              {[1, 2, 3].map((step) => {
                const trailDist = Math.max(usableStartPx, distAlongRampPx - step * 18);
                if (trailDist >= distAlongRampPx - 6) return null;
                const tx = topX + trailDist * ux + (blockH / 2) * nx;
                const ty = topY + trailDist * uy + (blockH / 2) * ny;
                return (
                  <circle
                    key={step}
                    cx={f2(tx)}
                    cy={f2(ty)}
                    r={f2(4 - step * 0.8)}
                    fill="#315BE8"
                  />
                );
              })}
            </g>
          )}

          {/* Sliding Mass Block */}
          <g
            transform={`translate(${f2(cx)}, ${f2(cy)}) rotate(${f2(params.angleDeg)})`}
          >
            {/* Subtle contact shadow */}
            <rect
              x={f2(-blockW / 2)}
              y={f2(blockH / 2 - 2)}
              width={f2(blockW)}
              height="4"
              rx="2"
              fill="#17243B"
              fillOpacity="0.18"
            />
            {/* Block Body */}
            <rect
              x={f2(-blockW / 2)}
              y={f2(-blockH / 2)}
              width={f2(blockW)}
              height={f2(blockH)}
              rx="6"
              fill="#1E3A8A"
              stroke="#0F172A"
              strokeWidth="2"
            />
            {/* Top specular highlight */}
            <rect
              x={f2(-blockW / 2 + 4)}
              y={f2(-blockH / 2 + 3)}
              width={f2(blockW - 8)}
              height="5"
              rx="2"
              fill="#60A5FA"
              fillOpacity="0.45"
            />
            {/* Mass Label */}
            <text
              x="0"
              y="4"
              fill="#FFFFFF"
              fontSize="11.5"
              fontWeight="700"
              fontFamily="var(--font-mono), monospace"
              textAnchor="middle"
            >
              {params.massKg.toFixed(1)} kg
            </text>
          </g>

          {/* Center-of-Mass Anchor Point */}
          {showForceVectors && (
            <circle cx={f2(cx)} cy={f2(cy)} r="3.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
          )}

          {/* =================================================================
              FORCE VECTORS (Physically Scaled & Age-Calibrated Labels)
             ================================================================= */}
          {showForceVectors && (
            <g>
              {/* 1. Gravity / Weight Vector (Straight Down) */}
              <VectorArrow
                x1={cx}
                y1={cy}
                dx={0}
                dy={weightLen}
                color="#DC2626"
                markerId="arrow-gravity"
                label={
                  tier === 'explorer'
                    ? 'Gravity'
                    : `F_g = ${snapshot.weightN.toFixed(1)} N`
                }
                labelDx={tier === 'explorer' ? 0 : -4}
                labelDy={16}
              />

              {/* 2. Normal Force Vector (Perpendicular Out of Ramp) */}
              {(tier !== 'explorer' || showComponents) && (
                <VectorArrow
                  x1={cx}
                  y1={cy}
                  dx={nx * normalLen}
                  dy={ny * normalLen}
                  color="#0F766E"
                  markerId="arrow-normal"
                  label={
                    tier === 'explorer'
                      ? 'Ramp Push'
                      : `N = ${snapshot.normalForceN.toFixed(1)} N`
                  }
                  labelDx={nx * 14 + 14}
                  labelDy={ny * 12 - 4}
                />
              )}

              {/* 3. Force Decomposition Components (F_parallel & F_perp) */}
              {params.angleDeg > 0 && (showComponents || tier === 'explorer') && (
                <>
                  {/* Downhill Gravity Component F_parallel */}
                  <VectorArrow
                    x1={cx}
                    y1={cy}
                    dx={ux * parallelLen}
                    dy={uy * parallelLen}
                    color="#991B1B"
                    markerId="arrow-component"
                    dashed={tier !== 'explorer'}
                    strokeWidth={2}
                    label={
                      tier === 'explorer'
                        ? 'Pull Down'
                        : `F∥ = ${snapshot.gravityParallelN.toFixed(1)} N`
                    }
                    labelDx={ux * 18 + 20}
                    labelDy={uy * 14 + 14}
                  />

                  {/* Perpendicular Component F_perp (Innovator & Discoverer when components toggled) */}
                  {tier !== 'explorer' && (
                    <VectorArrow
                      x1={cx}
                      y1={cy}
                      dx={-nx * perpLen}
                      dy={-ny * perpLen}
                      color="#991B1B"
                      markerId="arrow-component"
                      dashed
                      strokeWidth={1.8}
                      label={`F⊥ = ${snapshot.gravityPerpendicularN.toFixed(1)} N`}
                      labelDx={-nx * 24 - 28}
                      labelDy={-ny * 14 + 6}
                    />
                  )}
                </>
              )}

              {/* 4. Friction Force Vector (Uphill along ramp) */}
              {frictionLen > 0 && (
                <VectorArrow
                  x1={contactX}
                  y1={contactY}
                  dx={-ux * frictionLen}
                  dy={-uy * frictionLen}
                  color="#B45309"
                  markerId="arrow-friction"
                  label={
                    tier === 'explorer'
                      ? 'Friction'
                      : `${snapshot.regime === 'resting-static' ? 'f_s' : 'f_k'} = ${snapshot.activeFrictionN.toFixed(1)} N`
                  }
                  labelDx={-ux * 16 - 14}
                  labelDy={-uy * 16 - 10}
                />
              )}

              {/* 5. Net Force Vector (Offset above block for clarity) */}
              {tier !== 'explorer' && netLen > 0 && (
                <VectorArrow
                  x1={netOriginX}
                  y1={netOriginY}
                  dx={ux * netLen * netSign}
                  dy={uy * netLen * netSign}
                  color="#315BE8"
                  markerId="arrow-net"
                  strokeWidth={3.1}
                  label={`F_net = ${snapshot.netForceN.toFixed(1)} N`}
                  labelDx={ux * 14 * netSign + 16}
                  labelDy={uy * 10 * netSign - 10}
                />
              )}
            </g>
          )}
        </svg>
      </div>

      {/* Compact Color-Keyed + Text-Labeled Vector Legend */}
      <div className="px-4 py-2.5 bg-white border-t border-[#E6EBF2] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#64748B]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
            <span className="w-3 h-0.5 bg-[#DC2626] inline-block" aria-hidden="true" />
            <span>{tier === 'explorer' ? 'Gravity' : 'Weight (F_g)'}</span>
          </span>
          {tier !== 'explorer' && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
              <span className="w-3 h-0.5 bg-[#0F766E] inline-block" aria-hidden="true" />
              <span>Normal (N)</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
            <span className="w-3 h-0.5 bg-[#B45309] inline-block" aria-hidden="true" />
            <span>{tier === 'explorer' ? 'Friction' : 'Friction (f_s / f_k)'}</span>
          </span>
          {tier !== 'explorer' && (
            <span className="inline-flex items-center gap-1.5 font-medium text-[#17243B]">
              <span className="w-3 h-0.5 bg-[#315BE8] inline-block" aria-hidden="true" />
              <span>Net Force (F_net)</span>
            </span>
          )}
        </div>

        <div className="font-mono tabular-nums text-[#64748B]">
          t = {motion.elapsedSec.toFixed(2)} s · pos = {motion.positionM.toFixed(2)} m / {RAMP_LENGTH_M.toFixed(0)} m
        </div>
      </div>
    </div>
  );
}
