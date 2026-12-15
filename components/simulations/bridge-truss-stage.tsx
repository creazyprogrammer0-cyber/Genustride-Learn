'use client';

/**
 * Genustride Learn — 2D Pin-Jointed Truss Interactive SVG Stage
 *
 * Renders the structural truss geometry, real calculated member axial forces
 * (tension / compression / zero-force), calculated support reactions (Rx, Ry),
 * applied nodal loads (Px, Py), and optional physically-proportional elastic
 * deflection silhouette.
 *
 * Strictly deterministic SVG coordinate serialization (all coordinates rounded
 * via f2) with keyboard-accessible member and load-node interactions.
 */

import React, {useState} from 'react';
import type {AgeGroupId} from '@/lib/learning-taxonomy';
import type {
  LoadDistributionMode,
  MemberForceResult,
  NodalLoad,
  TrussAnalysisResult,
  TrussPresetDefinition,
} from '@/lib/simulations/bridge-truss-engineering';

export interface BridgeTrussStageProps {
  tier: AgeGroupId;
  preset: TrussPresetDefinition;
  loads: readonly NodalLoad[];
  distribution: LoadDistributionMode;
  result: TrussAnalysisResult;
  selectedMemberId: string | null;
  showForceLabels: boolean;
  showReactions: boolean;
  showExaggeratedDeflection: boolean;
  isSimplifiedMode: boolean;
  onSelectMember: (memberId: string) => void;
  onSelectLoadNode: (nodeId: string) => void;
}

const VIEW_W = 820;
const VIEW_H = 420;
const DECK_Y = 282;
const SPAN_LEFT_X = 110;
const SPAN_RIGHT_X = 710;
const SPAN_PX = SPAN_RIGHT_X - SPAN_LEFT_X; // 600 px for 12 m => 50 px/m
const SCALE_PX_PER_M = SPAN_PX / 12;

function f2(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : '0.00';
}

function toSvgX(xMeters: number): number {
  return SPAN_LEFT_X + xMeters * SCALE_PX_PER_M;
}

function toSvgY(yMeters: number): number {
  return DECK_Y - yMeters * SCALE_PX_PER_M;
}

function getMemberVisualStyle(
  member: MemberForceResult | undefined,
  isSolved: boolean
): {
  stroke: string;
  dashArray?: string;
  strokeWidth: number;
  tagPrefix: string;
  stateLabel: string;
} {
  if (!isSolved || !member) {
    return {
      stroke: '#64748B',
      strokeWidth: 5,
      tagPrefix: '',
      stateLabel: 'Not solved',
    };
  }

  if (member.state === 'zero') {
    return {
      stroke: '#94A3B8',
      dashArray: '6 5',
      strokeWidth: 4,
      tagPrefix: '0',
      stateLabel: 'Zero-force',
    };
  }

  const ratio = Math.min(1.4, Math.max(0.1, member.utilizationRatio));
  const strokeWidth = 4.5 + ratio * 4.5;

  if (member.state === 'tension') {
    return {
      stroke: member.isOverstressed ? '#991B1B' : '#DC2626',
      strokeWidth: member.isOverstressed ? strokeWidth + 1.5 : strokeWidth,
      tagPrefix: '+T',
      stateLabel: 'Tension',
    };
  }

  return {
    stroke: member.isOverstressed ? '#991B1B' : '#2563EB',
    strokeWidth: member.isOverstressed ? strokeWidth + 1.5 : strokeWidth,
    tagPrefix: '−C',
    stateLabel: 'Compression',
  };
}

export function BridgeTrussStage({
  tier,
  preset,
  loads,
  distribution,
  result,
  selectedMemberId,
  showForceLabels,
  showReactions,
  showExaggeratedDeflection,
  isSimplifiedMode,
  onSelectMember,
  onSelectLoadNode,
}: BridgeTrussStageProps) {
  const [focusedMemberId, setFocusedMemberId] = useState<string | null>(null);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);

  const nodeMap = new Map(preset.nodes.map((n) => [n.id, n]));
  const memberResultMap = new Map(result.members.map((m) => [m.id, m]));
  const displacementMap = new Map(result.displacements.map((d) => [d.nodeId, d]));
  const loadMap = new Map(loads.map((l) => [l.nodeId, l]));

  // Compute physically-proportional visual deflection scale (capped to keep diagram readable)
  const maxDeflMm = result.metrics?.maxDeflectionMm ?? 0;
  const applyDeflection =
    result.valid &&
    showExaggeratedDeflection &&
    !isSimplifiedMode &&
    maxDeflMm > 0.001;
  // Physical diagram scale is SCALE_PX_PER_M / 1000 = 0.05 px/mm.
  // Visual exaggeration scales proportionally to elastic displacement and reports exact magnification.
  const visualScalePxPerMm = applyDeflection
    ? Math.min(1.8, 16 / Math.max(maxDeflMm, 1))
    : 0;
  const physicalPxPerMm = SCALE_PX_PER_M / 1000;
  const visualExaggerationFactor = applyDeflection
    ? Math.max(1, Math.round(visualScalePxPerMm / physicalPxPerMm))
    : 1;

  const getRenderedNodeCoords = (nodeId: string): {x: number; y: number} => {
    const node = nodeMap.get(nodeId);
    if (!node) return {x: 0, y: 0};
    const baseX = toSvgX(node.x);
    const baseY = toSvgY(node.y);
    if (!applyDeflection) {
      return {x: baseX, y: baseY};
    }
    const disp = displacementMap.get(nodeId);
    if (!disp) return {x: baseX, y: baseY};
    return {
      x: baseX + disp.uxMm * visualScalePxPerMm,
      y: baseY - disp.uyMm * visualScalePxPerMm, // +uy is upward in physics, downward in SVG
    };
  };

  // Scaling reference for force arrows (loads and support reactions)
  const maxExternalForce = Math.max(
    20,
    ...loads.map((l) => Math.max(Math.abs(l.fyKN), Math.abs(l.fxKN))),
    ...result.reactions.map((r) => Math.max(Math.abs(r.ryKN), Math.abs(r.rxKN)))
  );

  const arrowLen = (forceKN: number, minLen = 22, spanLen = 26): number => {
    const mag = Math.abs(forceKN);
    if (mag < 0.05) return 0;
    return minLen + (Math.min(mag, maxExternalForce) / maxExternalForce) * spanLen;
  };

  const meterTicks = [0, 3, 6, 9, 12];

  return (
    <div className="rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] overflow-hidden">
      {/* Stage Top Context Bar */}
      <div className="px-4 py-2.5 bg-white border-b border-[#E6EBF2] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-[#17243B] font-semibold">
          <span>
            {tier === 'explorer' ? preset.explorerName : preset.name}
          </span>
          <span aria-hidden="true" className="text-[#CBD5E1]">
            ·
          </span>
          <span className="font-mono tabular-nums text-[#475569]">
            Span {preset.spanM} m × Height {preset.heightM.toFixed(1)} m
          </span>
          <span aria-hidden="true" className="text-[#CBD5E1]">
            ·
          </span>
          <span className="font-mono text-[#475569]">
            {tier === 'explorer'
              ? result.material.shortName
              : `${result.material.shortName} (σ_allow ${result.material.allowableStressMPa} MPa)`}
          </span>
        </div>

        <div className="font-mono tabular-nums text-[11px] text-[#475569]">
          {result.valid && result.metrics
            ? result.metrics.safetyRating === 'unloaded'
              ? 'Status: Ready (Unloaded)'
              : `Governing SF: ${
                  result.metrics.minSafetyFactor?.toFixed(2) ?? '—'
                } · Peak Sag: ${result.metrics.maxDeflectionMm.toFixed(2)} mm`
            : result.status === 'unstable'
              ? 'Status: Unstable Mechanism'
              : result.status === 'indeterminate'
                ? `Status: Statically Indeterminate (+${result.determinacyDelta})`
                : 'Status: Invalid / Singular'}
        </div>
      </div>

      {/* Main Responsive Structural SVG Canvas */}
      <div className="p-2 sm:p-3">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-label={`Interactive 2D structural truss diagram of ${preset.name}. ${result.message}`}
          className="w-full h-auto block select-none"
        >
          <defs>
            <marker
              id="truss-arrow-load"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
            </marker>
            <marker
              id="truss-arrow-reaction"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6.5"
              markerHeight="6.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#0F766E" />
            </marker>
            <pattern
              id="ground-hatch"
              width="8"
              height="8"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="8"
                stroke="#CBD5E1"
                strokeWidth="1.5"
              />
            </pattern>
          </defs>

          {/* Architectural Blueprint Background Grid */}
          <rect
            x="0"
            y="0"
            width={VIEW_W}
            height={VIEW_H}
            rx="10"
            fill="#FAFBFD"
          />
          {!isSimplifiedMode && (
            <g aria-hidden="true" stroke="#E2E8F0" strokeWidth="1">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => {
                const gx = toSvgX(m);
                return (
                  <line
                    key={`gx-${m}`}
                    x1={f2(gx)}
                    y1="42"
                    x2={f2(gx)}
                    y2="316"
                    strokeOpacity={m % 3 === 0 ? '0.8' : '0.35'}
                  />
                );
              })}
              {[0, 1, 2, 3, 4].map((h) => {
                const gy = toSvgY(h);
                return (
                  <line
                    key={`gy-${h}`}
                    x1="82"
                    y1={f2(gy)}
                    x2="738"
                    y2={f2(gy)}
                    strokeOpacity={h === 0 ? '0.9' : '0.4'}
                  />
                );
              })}
            </g>
          )}

          {/* River Gap & Solid Abutment Piers */}
          <g aria-hidden="true">
            {/* Left abutment block */}
            <rect
              x="22"
              y="306"
              width="112"
              height="96"
              rx="4"
              fill="#E2E8F0"
              stroke="#94A3B8"
              strokeWidth="1.2"
            />
            <rect x="22" y="306" width="112" height="14" fill="url(#ground-hatch)" />
            {/* Right abutment block */}
            <rect
              x="686"
              y="306"
              width="112"
              height="96"
              rx="4"
              fill="#E2E8F0"
              stroke="#94A3B8"
              strokeWidth="1.2"
            />
            <rect x="686" y="306" width="112" height="14" fill="url(#ground-hatch)" />
            {/* Open river / valley span below bridge */}
            <rect
              x="134"
              y="360"
              width="552"
              height="42"
              fill="#E0F2FE"
              fillOpacity="0.65"
            />
            <line
              x1="134"
              y1="360"
              x2="686"
              y2="360"
              stroke="#7DD3FC"
              strokeWidth="1.5"
              strokeDasharray="10 6"
            />
          </g>

          {/* Span Meter Scale Ruler */}
          <g aria-hidden="true">
            {meterTicks.map((m) => {
              const tx = toSvgX(m);
              return (
                <g key={`tick-${m}`}>
                  <line
                    x1={f2(tx)}
                    y1="318"
                    x2={f2(tx)}
                    y2="326"
                    stroke="#94A3B8"
                    strokeWidth="1.2"
                  />
                  <text
                    x={f2(tx)}
                    y="340"
                    textAnchor="middle"
                    fontSize="11"
                    fontFamily="monospace"
                    fill="#64748B"
                  >
                    {m} m
                  </text>
                </g>
              );
            })}
          </g>

          {/* Undeformed Reference Ghost Silhouette + Explicit Exaggeration Scale Notice */}
          {applyDeflection && (
            <g aria-hidden="true">
              <g
                stroke="#94A3B8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                strokeOpacity="0.55"
              >
                {preset.members.map((member) => {
                  const s = nodeMap.get(member.startNodeId);
                  const e = nodeMap.get(member.endNodeId);
                  if (!s || !e) return null;
                  return (
                    <line
                      key={`ghost-${member.id}`}
                      x1={f2(toSvgX(s.x))}
                      y1={f2(toSvgY(s.y))}
                      x2={f2(toSvgX(e.x))}
                      y2={f2(toSvgY(e.y))}
                    />
                  );
                })}
              </g>
              <rect
                x="185"
                y="12"
                width="450"
                height="22"
                rx="4"
                fill="#FFFFFF"
                fillOpacity="0.92"
                stroke="#CBD5E1"
                strokeWidth="1"
              />
              <text
                x="410"
                y="26.5"
                textAnchor="middle"
                fontSize="10.5"
                fontFamily="monospace"
                fontWeight="600"
                fill="#475569"
              >
                Visual sag exaggerated {visualExaggerationFactor}× for clarity (actual peak: {maxDeflMm.toFixed(2)} mm)
              </text>
            </g>
          )}

          {/* Unstable Mechanism Sway Ghost Illustration (for Unbraced Frame only) */}
          {result.status === 'unstable' &&
            preset.id === 'unbraced-frame' &&
            !isSimplifiedMode && (
              <g
                aria-hidden="true"
                stroke="#DC2626"
                strokeWidth="2"
                strokeDasharray="6 5"
                strokeOpacity="0.45"
              >
                {preset.members.map((member) => {
                  const s = nodeMap.get(member.startNodeId);
                  const e = nodeMap.get(member.endNodeId);
                  if (!s || !e) return null;
                  const swayS = s.y > 0 ? 40 : 0;
                  const swayE = e.y > 0 ? 40 : 0;
                  return (
                    <line
                      key={`sway-${member.id}`}
                      x1={f2(toSvgX(s.x) + swayS)}
                      y1={f2(toSvgY(s.y) + (s.y > 0 ? 8 : 0))}
                      x2={f2(toSvgX(e.x) + swayE)}
                      y2={f2(toSvgY(e.y) + (e.y > 0 ? 8 : 0))}
                    />
                  );
                })}
                <text
                  x="410"
                  y="98"
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill="#B91C1C"
                >
                  Unbraced rectangles fold sideways under load (mechanism)
                </text>
              </g>
            )}

          {/* Truss Members (Interactive Clickable / Keyboard-Focusable Bars) */}
          <g>
            {preset.members.map((member) => {
              const p1 = getRenderedNodeCoords(member.startNodeId);
              const p2 = getRenderedNodeCoords(member.endNodeId);
              const memberRes = memberResultMap.get(member.id);
              const visual = getMemberVisualStyle(memberRes, result.valid);
              const isSelected = selectedMemberId === member.id;
              const isFocused = focusedMemberId === member.id;
              // Place vertical bar labels higher (30% from top joint) so downward deck load arrows never overlap them
              const anchorRatio = member.role === 'vertical' ? 0.68 : 0.5;
              const midX = p1.x + (p2.x - p1.x) * anchorRatio;
              const midY = p1.y + (p2.y - p1.y) * anchorRatio;

              // Offset label slightly perpendicular to bar so it stays readable
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const len = Math.hypot(dx, dy) || 1;
              let nx = -dy / len;
              let ny = dx / len;
              // Keep top/bottom chord labels outside the interior
              if (member.role === 'bottom-chord') {
                nx = 0;
                ny = 1;
              } else if (member.role === 'top-chord') {
                nx = 0;
                ny = -1;
              } else if (member.role === 'vertical') {
                nx = 1;
                ny = 0;
              }
              const labelOffset =
                member.role === 'bottom-chord'
                  ? 18
                  : member.role === 'top-chord'
                    ? 16
                    : member.role === 'vertical'
                      ? 36
                      : 14;
              const lx = midX + nx * labelOffset;
              const ly = midY + ny * labelOffset;

              const ariaDesc =
                result.valid && memberRes
                  ? `${member.label}: ${visual.stateLabel}, axial force ${memberRes.axialForceKN.toFixed(
                      1
                    )} kilonewtons, stress ${memberRes.absStressMPa.toFixed(
                      1
                    )} megapascals${
                      memberRes.isOverstressed ? ', overstressed' : ''
                    }`
                  : `${member.label}: ${result.status}`;

              return (
                <g
                  key={member.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect member ${ariaDesc}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectMember(member.id)}
                  onFocus={() => setFocusedMemberId(member.id)}
                  onBlur={() =>
                    setFocusedMemberId((prev) =>
                      prev === member.id ? null : prev
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectMember(member.id);
                    }
                  }}
                  className="cursor-pointer"
                >
                  {/* Generous invisible hit area for touch/click */}
                  <line
                    x1={f2(p1.x)}
                    y1={f2(p1.y)}
                    x2={f2(p2.x)}
                    y2={f2(p2.y)}
                    stroke="transparent"
                    strokeWidth="20"
                  />

                  {/* Keyboard Focus Ring Halo */}
                  {isFocused && (
                    <line
                      x1={f2(p1.x)}
                      y1={f2(p1.y)}
                      x2={f2(p2.x)}
                      y2={f2(p2.y)}
                      stroke="#315BE8"
                      strokeOpacity="0.9"
                      strokeWidth={f2(visual.strokeWidth + 12)}
                      strokeDasharray="6 4"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Selection Halo */}
                  {isSelected && (
                    <line
                      x1={f2(p1.x)}
                      y1={f2(p1.y)}
                      x2={f2(p2.x)}
                      y2={f2(p2.y)}
                      stroke="#F3A644"
                      strokeOpacity="0.45"
                      strokeWidth={f2(visual.strokeWidth + 9)}
                      strokeLinecap="round"
                    />
                  )}

                  {/* Overstress Warning Outline */}
                  {result.valid && memberRes?.isOverstressed && (
                    <line
                      x1={f2(p1.x)}
                      y1={f2(p1.y)}
                      x2={f2(p2.x)}
                      y2={f2(p2.y)}
                      stroke="#FCA5A5"
                      strokeWidth={f2(visual.strokeWidth + 5)}
                      strokeLinecap="round"
                    />
                  )}

                  {/* Structural Bar */}
                  <line
                    x1={f2(p1.x)}
                    y1={f2(p1.y)}
                    x2={f2(p2.x)}
                    y2={f2(p2.y)}
                    stroke={visual.stroke}
                    strokeWidth={f2(visual.strokeWidth)}
                    strokeDasharray={visual.dashArray}
                    strokeLinecap="round"
                  />

                  {/* Calculated Force Label on Bar */}
                  {result.valid &&
                    memberRes &&
                    showForceLabels &&
                    result.metrics?.safetyRating !== 'unloaded' && (
                      <g aria-hidden="true">
                        <rect
                          x={f2(lx - (tier === 'explorer' ? 18 : 31))}
                          y={f2(ly - 9)}
                          width={tier === 'explorer' ? '36' : '62'}
                          height="18"
                          rx="4"
                          fill="#FFFFFF"
                          fillOpacity="0.94"
                          stroke={isSelected ? '#F3A644' : '#E2E8F0'}
                          strokeWidth={isSelected ? '1.5' : '1'}
                        />
                        <text
                          x={f2(lx)}
                          y={f2(ly + 3.5)}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="monospace"
                          fill={
                            memberRes.isOverstressed
                              ? '#991B1B'
                              : memberRes.state === 'tension'
                                ? '#B91C1C'
                                : memberRes.state === 'compression'
                                  ? '#1D4ED8'
                                  : '#64748B'
                          }
                        >
                          {tier === 'explorer'
                            ? memberRes.isOverstressed
                              ? '!'
                              : memberRes.state === 'tension'
                                ? 'PULL'
                                : memberRes.state === 'compression'
                                  ? 'PUSH'
                                  : '0'
                            : memberRes.state === 'zero'
                              ? '0 kN'
                              : `${memberRes.axialForceKN > 0 ? '+' : '−'}${memberRes.absForceKN.toFixed(
                                  1
                                )}`}
                        </text>
                      </g>
                    )}
                </g>
              );
            })}
          </g>

          {/* Supports (Pin & Roller Engineering Symbols) */}
          {preset.nodes.map((node) => {
            if (node.support === 'none') return null;
            const nx = toSvgX(node.x);
            const ny = toSvgY(node.y);
            return (
              <g key={`support-${node.id}`} aria-hidden="true">
                {node.support === 'pin' && (
                  <>
                    <polygon
                      points={`${f2(nx)},${f2(ny + 6)} ${f2(nx - 14)},${f2(
                        ny + 24
                      )} ${f2(nx + 14)},${f2(ny + 24)}`}
                      fill="#17243B"
                      stroke="#0F172A"
                      strokeWidth="1.5"
                    />
                    <text
                      x={f2(nx)}
                      y={f2(ny + 38)}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#334155"
                    >
                      Pin
                    </text>
                  </>
                )}
                {node.support === 'roller-y' && (
                  <>
                    <polygon
                      points={`${f2(nx)},${f2(ny + 6)} ${f2(nx - 13)},${f2(
                        ny + 19
                      )} ${f2(nx + 13)},${f2(ny + 19)}`}
                      fill="#334155"
                      stroke="#0F172A"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={f2(nx - 7)}
                      cy={f2(ny + 22.5)}
                      r="3.2"
                      fill="#FFFFFF"
                      stroke="#0F172A"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={f2(nx + 7)}
                      cy={f2(ny + 22.5)}
                      r="3.2"
                      fill="#FFFFFF"
                      stroke="#0F172A"
                      strokeWidth="1.5"
                    />
                    <text
                      x={f2(nx)}
                      y={f2(ny + 38)}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill="#334155"
                    >
                      Roller
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* Calculated External Support Reaction Arrows (Only When Solved & Loaded) */}
          {result.valid &&
            showReactions &&
            result.reactions.map((reaction) => {
              const node = nodeMap.get(reaction.nodeId);
              if (!node) return null;
              const nx = toSvgX(node.x);
              const ny = toSvgY(node.y);
              const ryLen = arrowLen(reaction.ryKN, 26, 32);
              const rxLen = arrowLen(reaction.rxKN, 26, 30);
              const isLeftSide = node.x < preset.spanM / 2;
              const isUpwardRy = reaction.ryKN >= 0;

              return (
                <g key={`reaction-${reaction.nodeId}`} aria-hidden="true">
                  {ryLen > 0 && (
                    <>
                      <line
                        x1={f2(nx)}
                        y1={f2(isUpwardRy ? ny + 48 + ryLen : ny + 46)}
                        x2={f2(nx)}
                        y2={f2(isUpwardRy ? ny + 46 : ny + 48 + ryLen)}
                        stroke="#0F766E"
                        strokeWidth="3"
                        markerEnd="url(#truss-arrow-reaction)"
                      />
                      <text
                        x={f2(nx + (isLeftSide ? 12 : -12))}
                        y={f2(ny + 48 + ryLen * 0.65)}
                        textAnchor={isLeftSide ? 'start' : 'end'}
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="monospace"
                        fill="#0F766E"
                      >
                        {tier === 'explorer'
                          ? `${isUpwardRy ? 'Up' : 'Down'} ${Math.abs(
                              reaction.ryKN
                            ).toFixed(0)} kN`
                          : `Ry = ${reaction.ryKN.toFixed(1)} kN`}
                      </text>
                    </>
                  )}
                  {rxLen > 0 && (
                    <>
                      <line
                        x1={f2(
                          reaction.rxKN < 0
                            ? nx - 18
                            : nx - 18 - rxLen
                        )}
                        y1={f2(ny)}
                        x2={f2(
                          reaction.rxKN < 0
                            ? nx - 18 - rxLen
                            : nx - 18
                        )}
                        y2={f2(ny)}
                        stroke="#0F766E"
                        strokeWidth="3"
                        markerEnd="url(#truss-arrow-reaction)"
                      />
                      <rect
                        x="10"
                        y={f2(ny - 28)}
                        width="92"
                        height="18"
                        rx="4"
                        fill="#FFFFFF"
                        fillOpacity="0.94"
                        stroke="#99F6E4"
                        strokeWidth="1"
                      />
                      <text
                        x="56"
                        y={f2(ny - 15.5)}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="700"
                        fontFamily="monospace"
                        fill="#0F766E"
                      >
                        Rx = {reaction.rxKN.toFixed(1)} kN
                      </text>
                    </>
                  )}
                </g>
              );
            })}

          {/* Applied External Nodal Load Arrows */}
          {loads.map((load) => {
            const p = getRenderedNodeCoords(load.nodeId);
            const vyLen = arrowLen(load.fyKN);
            const hxLen = arrowLen(load.fxKN);
            return (
              <g key={`load-${load.nodeId}`} aria-hidden="true">
                {vyLen > 0 && (
                  <>
                    <line
                      x1={f2(p.x)}
                      y1={f2(p.y - 16 - vyLen)}
                      x2={f2(p.x)}
                      y2={f2(p.y - 12)}
                      stroke="#D97706"
                      strokeWidth="3.2"
                      markerEnd="url(#truss-arrow-load)"
                    />
                    <rect
                      x={f2(p.x - 35)}
                      y={f2(p.y - 36 - vyLen)}
                      width="70"
                      height="18"
                      rx="4"
                      fill="#FEF3C7"
                      stroke="#F59E0B"
                      strokeWidth="1"
                    />
                    <text
                      x={f2(p.x)}
                      y={f2(p.y - 23.5 - vyLen)}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="monospace"
                      fill="#92400E"
                    >
                      {Math.abs(load.fyKN).toFixed(0)} kN ↓
                    </text>
                  </>
                )}
                {hxLen > 0 && (
                  <>
                    <line
                      x1={f2(
                        load.fxKN > 0 ? p.x + 12 : p.x - 12
                      )}
                      y1={f2(p.y)}
                      x2={f2(
                        load.fxKN > 0 ? p.x + 12 + hxLen : p.x - 12 - hxLen
                      )}
                      y2={f2(p.y)}
                      stroke="#D97706"
                      strokeWidth="3"
                      markerEnd="url(#truss-arrow-load)"
                    />
                    <text
                      x={f2(
                        load.fxKN > 0 ? p.x + 16 + hxLen : p.x - 16 - hxLen
                      )}
                      y={f2(p.y + 4)}
                      textAnchor={load.fxKN > 0 ? 'start' : 'end'}
                      fontSize="11"
                      fontWeight="700"
                      fontFamily="monospace"
                      fill="#92400E"
                    >
                      {load.fxKN > 0 ? '+' : ''}
                      {load.fxKN.toFixed(0)} kN
                    </text>
                  </>
                )}
              </g>
            );
          })}

          {/* Pin Joints (Nodes) — Loadable Deck Joints Are Clickable in Single-Node Mode */}
          <g>
            {preset.nodes.map((node) => {
              const p = getRenderedNodeCoords(node.id);
              const isLoaded = loadMap.has(node.id) &&
                (Math.abs(loadMap.get(node.id)!.fyKN) > 0 ||
                  Math.abs(loadMap.get(node.id)!.fxKN) > 0);
              const canClickForLoad =
                Boolean(node.loadable) && distribution === 'single-node';
              const isNodeFocused = focusedNodeId === node.id;
              const shortCode = node.label.split(' ')[0];

              return (
                <g
                  key={node.id}
                  role={canClickForLoad ? 'button' : undefined}
                  tabIndex={canClickForLoad ? 0 : undefined}
                  aria-label={
                    canClickForLoad
                      ? `Place load at joint ${node.label}`
                      : undefined
                  }
                  onClick={
                    canClickForLoad ? () => onSelectLoadNode(node.id) : undefined
                  }
                  onFocus={
                    canClickForLoad
                      ? () => setFocusedNodeId(node.id)
                      : undefined
                  }
                  onBlur={
                    canClickForLoad
                      ? () =>
                          setFocusedNodeId((prev) =>
                            prev === node.id ? null : prev
                          )
                      : undefined
                  }
                  onKeyDown={
                    canClickForLoad
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectLoadNode(node.id);
                          }
                        }
                      : undefined
                  }
                  className={canClickForLoad ? 'cursor-pointer' : undefined}
                >
                  {canClickForLoad && isNodeFocused && (
                    <circle
                      cx={f2(p.x)}
                      cy={f2(p.y)}
                      r="18"
                      fill="none"
                      stroke="#315BE8"
                      strokeWidth="2.5"
                      strokeDasharray="4 3"
                    />
                  )}
                  {canClickForLoad && (
                    <circle
                      cx={f2(p.x)}
                      cy={f2(p.y)}
                      r="14"
                      fill={isLoaded ? '#FEF3C7' : '#EFF6FF'}
                      fillOpacity="0.65"
                      stroke={isLoaded ? '#D97706' : '#315BE8'}
                      strokeWidth="1.2"
                      strokeDasharray={isLoaded ? undefined : '3 2'}
                    />
                  )}
                  <circle
                    cx={f2(p.x)}
                    cy={f2(p.y)}
                    r="6.5"
                    fill="#FFFFFF"
                    stroke={isLoaded ? '#D97706' : '#17243B'}
                    strokeWidth="2.4"
                  />
                  <text
                    x={f2(p.x)}
                    y={f2(node.y > 0 ? p.y - 13 : p.y + 22)}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill="#17243B"
                  >
                    {shortCode}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Diagnostic Overlay Banner for Unstable / Indeterminate / Singular Cases */}
          {!result.valid && (
            <g aria-hidden="true">
              <rect
                x="148"
                y="16"
                width="524"
                height="46"
                rx="8"
                fill={result.status === 'indeterminate' ? '#EFF6FF' : '#FEF2F2'}
                stroke={result.status === 'indeterminate' ? '#315BE8' : '#DC2626'}
                strokeWidth="1.4"
              />
              <text
                x="410"
                y="35"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={result.status === 'indeterminate' ? '#1E3A8A' : '#991B1B'}
              >
                {result.message}
              </text>
              <text
                x="410"
                y="52"
                textAnchor="middle"
                fontSize="11"
                fontFamily="monospace"
                fill="#475569"
              >
                {result.determinacyFormula}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Explicit Dual-Coded Color + Text Legend (Accessible to Color-Blind Learners) */}
      <div className="px-4 py-2.5 bg-white border-t border-[#E6EBF2] flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 text-[11px] text-[#475569]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#B91C1C]">
            <span
              aria-hidden="true"
              className="inline-block w-4 h-1 rounded bg-[#DC2626]"
            />
            <span>{tier === 'explorer' ? 'Pulling (+T)' : 'Tension (+T)'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8]">
            <span
              aria-hidden="true"
              className="inline-block w-4 h-1 rounded bg-[#2563EB]"
            />
            <span>
              {tier === 'explorer' ? 'Squeezing (−C)' : 'Compression (−C)'}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#64748B]">
            <span
              aria-hidden="true"
              className="inline-block w-4 border-t-2 border-dashed border-[#94A3B8]"
            />
            <span>Zero-Force (0)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#92400E]">
            <span aria-hidden="true">↓</span>
            <span>Applied Load</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E]">
            <span aria-hidden="true">↑</span>
            <span>Support Reaction</span>
          </span>
        </div>

        <span className="text-[11px] text-[#64748B]">
          Click any bar to inspect ·{' '}
          {distribution === 'single-node'
            ? 'Click dashed deck joints to move load'
            : 'Load shared evenly across deck joints'}
        </span>
      </div>
    </div>
  );
}
