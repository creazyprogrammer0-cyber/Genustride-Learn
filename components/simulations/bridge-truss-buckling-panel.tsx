'use client';

/**
 * Genustride Learn — Innovator (14–16) Compression Stability & Euler Buckling Inspector
 *
 * Strictly rendered for Innovator learners inside the Bridge & Truss Design Explorer.
 * Evaluates Euler critical buckling load P_cr = π²EI / (KL)², dimension-derived
 * cross-section properties (Solid Square, Solid Rectangular, Solid Circular),
 * slenderness-based Euler applicability, distinct failure modes, equal-area section
 * comparison, and an optional illustrative buckling mode SVG diagram.
 */

import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {SimulationSliderControl} from '@/components/simulations/simulation-primitives';
import type {
  MemberForceResult,
  StructuralMaterialId,
  TrussAnalysisResult,
} from '@/lib/simulations/bridge-truss-engineering';
import {
  DEFAULT_PINNED_EFFECTIVE_LENGTH_K,
  EULER_BUCKLING_ASSUMPTIONS,
  analyzeEulerBuckling,
  compareEqualAreaCrossSections,
  createSectionDimensionsForArea,
  type CrossSectionInput,
  type CrossSectionShapeId,
  type EulerBucklingResult,
} from '@/lib/simulations/bridge-truss-buckling';

export interface BridgeTrussBucklingPanelProps {
  readonly result: TrussAnalysisResult;
  readonly materialId: StructuralMaterialId;
  readonly trussAreaCm2: number;
  readonly selectedMember: MemberForceResult | null;
  readonly isSimplifiedMode: boolean;
  readonly onSelectMember: (memberId: string) => void;
}

function f2(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : '0.00';
}

function buildHalfSineBucklePath(
  startX: number,
  topY: number,
  bottomY: number,
  amplitudePx: number,
  steps = 28
): string {
  const height = bottomY - topY;
  const parts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = topY + t * height;
    const x = startX + amplitudePx * Math.sin(Math.PI * t);
    parts.push(`${i === 0 ? 'M' : 'L'} ${f2(x)} ${f2(y)}`);
  }
  return parts.join(' ');
}

function IllustrativeBucklingSvg({
  buckling,
  memberLabel,
  isSimplifiedMode,
}: {
  readonly buckling: EulerBucklingResult;
  readonly memberLabel: string;
  readonly isSimplifiedMode: boolean;
}) {
  const section = buckling.section;
  if (!buckling.valid || !section) return null;

  const isCompression = buckling.compressionState === 'compression';
  const isBucklingPredicted =
    buckling.failureAssessment.elasticBucklingStatus === 'buckling-predicted';
  const isLowMargin =
    buckling.failureAssessment.elasticBucklingStatus === 'low-buckling-margin';
  const isUnreliable = !buckling.isEulerReliableCapacity;

  // Exaggerated illustrative lateral deflection amplitude (purely illustrative first-mode shape)
  const buckleAmpPx = !isCompression
    ? 0
    : isBucklingPredicted
      ? 42
      : isLowMargin
        ? 26
        : 16;

  const colX = 165;
  const colTopY = 58;
  const colBotY = 202;
  const buckledPath = buildHalfSineBucklePath(
    colX,
    colTopY,
    colBotY,
    buckleAmpPx
  );

  const curveStroke = isBucklingPredicted
    ? '#DC2626'
    : isUnreliable
      ? '#D97706'
      : isLowMargin
        ? '#D97706'
        : '#2563EB';

  // Load comparison bar scaling
  const pActual = buckling.appliedCompressionKN;
  const pEuler = buckling.theoreticalEulerLoadKN;
  const maxBarKN = Math.max(10, pActual, pEuler) * 1.12;
  const barTrackX = 452;
  const barTrackW = 266;
  const actualBarW = Math.min(barTrackW, (pActual / maxBarKN) * barTrackW);
  const eulerMarkerX =
    barTrackX + Math.min(barTrackW, (pEuler / maxBarKN) * barTrackW);

  // Cross-section sketch scaling inside 72x72 box centered at (585, 86)
  const secCx = 585;
  const secCy = 88;
  const maxSketchPx = 54;
  let rectW = 36;
  let rectH = 36;
  let circleR = 22;

  if (section.shape === 'solid-rectangle') {
    const ratio = Math.sqrt(section.iMaxM4 / Math.max(section.iMinM4, 1e-18));
    // ratio = maxDim / minDim
    const clampedRatio = Math.min(4.5, Math.max(1, ratio));
    rectH = maxSketchPx;
    rectW = Math.max(12, maxSketchPx / clampedRatio);
  } else if (section.shape === 'solid-square') {
    rectW = 40;
    rectH = 40;
  } else {
    circleR = 22;
  }

  return (
    <div className="rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] overflow-hidden">
      <div className="p-2.5 sm:p-3">
        <svg
          viewBox="0 0 760 278"
          role="img"
          aria-label={`Illustrative pinned-pinned buckling diagram for ${memberLabel}. Actual compression ${pActual.toFixed(
            1
          )} kilonewtons versus theoretical Euler critical load ${pEuler.toFixed(
            1
          )} kilonewtons.`}
          className="w-full h-auto block select-none"
        >
          <defs>
            <marker
              id="buckle-arrow-load"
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
              id="buckle-arrow-axis"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
            </marker>
          </defs>

          <rect
            x="0"
            y="0"
            width="760"
            height="278"
            rx="10"
            fill="#FFFFFF"
          />

          {/* Left Zone: Column Buckling Mode Illustration */}
          <rect
            x="14"
            y="14"
            width="396"
            height="214"
            rx="8"
            fill="#FAFBFD"
            stroke="#E2E8F0"
            strokeWidth="1"
          />
          <text
            x="28"
            y="34"
            fontSize="11.5"
            fontWeight="700"
            fill="#17243B"
          >
            Idealized Pinned–Pinned Column (K = {buckling.effectiveLengthFactorK.toFixed(1)})
          </text>

          {/* Effective Length Dimension Bracket */}
          <g aria-hidden="true" stroke="#64748B" strokeWidth="1.2">
            <line x1="72" y1={f2(colTopY)} x2="72" y2={f2(colBotY)} />
            <line x1="65" y1={f2(colTopY)} x2="79" y2={f2(colTopY)} />
            <line x1="65" y1={f2(colBotY)} x2="79" y2={f2(colBotY)} />
          </g>
          <text
            x="64"
            y={f2((colTopY + colBotY) / 2 - 4)}
            textAnchor="end"
            fontSize="10.5"
            fontFamily="monospace"
            fontWeight="700"
            fill="#334155"
          >
            L_e = {buckling.effectiveLengthM.toFixed(2)} m
          </text>
          <text
            x="64"
            y={f2((colTopY + colBotY) / 2 + 10)}
            textAnchor="end"
            fontSize="9.5"
            fontFamily="monospace"
            fill="#64748B"
          >
            λ = {buckling.slendernessRatio.toFixed(1)}
          </text>

          {/* Original Straight Column Geometry */}
          <line
            x1={f2(colX)}
            y1={f2(colTopY)}
            x2={f2(colX)}
            y2={f2(colBotY)}
            stroke="#94A3B8"
            strokeWidth="4"
            strokeDasharray="5 4"
            strokeLinecap="round"
          />

          {/* Exaggerated First-Mode Buckled Shape (only in compression) */}
          {isCompression && !isSimplifiedMode && (
            <path
              d={buckledPath}
              fill="none"
              stroke={curveStroke}
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          )}
          {isCompression && isSimplifiedMode && (
            <path
              d={buckledPath}
              fill="none"
              stroke={curveStroke}
              strokeWidth="3.5"
              strokeDasharray="8 4"
              strokeLinecap="round"
            />
          )}

          {/* Mid-height Illustrative Mode Callout */}
          {isCompression ? (
            <g aria-hidden="true">
              <line
                x1={f2(colX)}
                y1={f2((colTopY + colBotY) / 2)}
                x2={f2(colX + buckleAmpPx)}
                y2={f2((colTopY + colBotY) / 2)}
                stroke={curveStroke}
                strokeWidth="1.4"
                strokeDasharray="3 2"
              />
              <text
                x={f2(colX + buckleAmpPx + 10)}
                y={f2((colTopY + colBotY) / 2 - 4)}
                fontSize="10.5"
                fontWeight="700"
                fill={curveStroke}
              >
                Illustrative 1st Mode
              </text>
              <text
                x={f2(colX + buckleAmpPx + 10)}
                y={f2((colTopY + colBotY) / 2 + 10)}
                fontSize="9.5"
                fill="#475569"
              >
                Half-sine y(x) = δ·sin(πx/L)
              </text>
              <text
                x={f2(colX + buckleAmpPx + 10)}
                y={f2((colTopY + colBotY) / 2 + 23)}
                fontSize="9.5"
                fill="#64748B"
              >
                (not post-buckling deflection)
              </text>
            </g>
          ) : (
            <text
              x="212"
              y="132"
              fontSize="11"
              fontWeight="700"
              fill="#475569"
            >
              {buckling.compressionState === 'tension'
                ? 'In Tension — pulled straight (no buckling)'
                : 'Zero-Force — no axial compression'}
            </text>
          )}

          {/* Top & Bottom Idealized Pin Joints */}
          <circle
            cx={f2(colX)}
            cy={f2(colTopY)}
            r="5.5"
            fill="#FFFFFF"
            stroke="#17243B"
            strokeWidth="2.2"
          />
          <circle
            cx={f2(colX)}
            cy={f2(colBotY)}
            r="5.5"
            fill="#FFFFFF"
            stroke="#17243B"
            strokeWidth="2.2"
          />
          {/* Bottom Pin Support Triangle */}
          <polygon
            points={`${f2(colX)},${f2(colBotY + 6)} ${f2(colX - 11)},${f2(
              colBotY + 19
            )} ${f2(colX + 11)},${f2(colBotY + 19)}`}
            fill="#334155"
          />

          {/* Axial Compression Load Arrow at Top Pin */}
          {isCompression && (
            <g aria-hidden="true">
              <line
                x1={f2(colX)}
                y1="20"
                x2={f2(colX)}
                y2={f2(colTopY - 10)}
                stroke="#D97706"
                strokeWidth="3.2"
                markerEnd="url(#buckle-arrow-load)"
              />
              <rect
                x={f2(colX + 14)}
                y="24"
                width="130"
                height="20"
                rx="4"
                fill="#FEF3C7"
                stroke="#F59E0B"
                strokeWidth="1"
              />
              <text
                x={f2(colX + 79)}
                y="37.5"
                textAnchor="middle"
                fontSize="10.5"
                fontFamily="monospace"
                fontWeight="700"
                fill="#92400E"
              >
                P = {pActual.toFixed(1)} kN ↓
              </text>
            </g>
          )}

          {/* Legend under left diagram */}
          <g aria-hidden="true" fontSize="9.5" fill="#475569">
            <line
              x1="28"
              y1="216"
              x2="48"
              y2="216"
              stroke="#94A3B8"
              strokeWidth="3"
              strokeDasharray="4 3"
            />
            <text x="54" y="219.5">
              Original straight axis
            </text>
            <line
              x1="176"
              y1="216"
              x2="196"
              y2="216"
              stroke={curveStroke}
              strokeWidth="3"
            />
            <text x="202" y="219.5">
              Exaggerated mode shape
            </text>
          </g>

          {/* Right Zone: Cross-Section Weak-Axis Sketch + Load vs. P_cr Indicator */}
          <rect
            x="426"
            y="14"
            width="320"
            height="214"
            rx="8"
            fill="#FAFBFD"
            stroke="#E2E8F0"
            strokeWidth="1"
          />
          <text
            x="442"
            y="34"
            fontSize="11.5"
            fontWeight="700"
            fill="#17243B"
          >
            Cross-Section &amp; Critical Load Indicator
          </text>

          {/* Section Shape Sketch */}
          <g aria-hidden="true">
            {section.shape === 'solid-circle' ? (
              <circle
                cx={f2(secCx)}
                cy={f2(secCy)}
                r={f2(circleR)}
                fill="#DBEAFE"
                stroke="#2563EB"
                strokeWidth="2"
              />
            ) : (
              <rect
                x={f2(secCx - rectW / 2)}
                y={f2(secCy - rectH / 2)}
                width={f2(rectW)}
                height={f2(rectH)}
                rx="2"
                fill="#DBEAFE"
                stroke="#2563EB"
                strokeWidth="2"
              />
            )}
            {/* Weak-axis bending neutral line */}
            <line
              x1={f2(secCx)}
              y1={f2(secCy - 34)}
              x2={f2(secCx)}
              y2={f2(secCy + 34)}
              stroke="#1E3A8A"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            {/* Buckling direction arrows perpendicular to weak axis */}
            <line
              x1={f2(secCx + (section.shape === 'solid-circle' ? circleR : rectW / 2) + 5)}
              y1={f2(secCy)}
              x2={f2(secCx + (section.shape === 'solid-circle' ? circleR : rectW / 2) + 22)}
              y2={f2(secCy)}
              stroke="#2563EB"
              strokeWidth="1.8"
              markerEnd="url(#buckle-arrow-axis)"
            />
            <text
              x="442"
              y="78"
              fontSize="10"
              fontWeight="700"
              fill="#17243B"
            >
              {section.label}
            </text>
            <text
              x="442"
              y="92"
              fontSize="10"
              fontFamily="monospace"
              fill="#475569"
            >
              {section.dimensionSummary}
            </text>
            <text
              x="442"
              y="106"
              fontSize="9.5"
              fontFamily="monospace"
              fill="#1D4ED8"
            >
              I_min = {section.iMinCm4.toFixed(2)} cm⁴
            </text>
            <text
              x={f2(secCx + 32)}
              y={f2(secCy - 10)}
              fontSize="9.5"
              fontWeight="600"
              fill="#1E3A8A"
            >
              {section.governingAxis === 'weak-axis'
                ? 'Buckles about'
                : 'Symmetric'}
            </text>
            <text
              x={f2(secCx + 32)}
              y={f2(secCy + 3)}
              fontSize="9.5"
              fontWeight="600"
              fill="#1E3A8A"
            >
              {section.governingAxis === 'weak-axis'
                ? 'weak axis →'
                : 'all axes →'}
            </text>
          </g>

          {/* Horizontal Comparison Bar: Actual P vs. Euler P_cr */}
          <g aria-hidden="true">
            <text
              x="442"
              y="148"
              fontSize="10"
              fontWeight="700"
              fill="#17243B"
            >
              Actual Compression (P) vs. Euler P_cr
            </text>
            <rect
              x={f2(barTrackX)}
              y="158"
              width={f2(barTrackW)}
              height="18"
              rx="4"
              fill="#E2E8F0"
            />
            {actualBarW > 0 && (
              <rect
                x={f2(barTrackX)}
                y="158"
                width={f2(actualBarW)}
                height="18"
                rx="4"
                fill={
                  isBucklingPredicted
                    ? '#DC2626'
                    : isUnreliable
                      ? '#D97706'
                      : '#2563EB'
                }
              />
            )}
            {/* Euler Critical Load Marker Line */}
            <line
              x1={f2(eulerMarkerX)}
              y1="152"
              x2={f2(eulerMarkerX)}
              y2="182"
              stroke={isUnreliable ? '#92400E' : '#0F766E'}
              strokeWidth="2.5"
              strokeDasharray={isUnreliable ? '3 2' : undefined}
            />
            <text
              x="452"
              y="198"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
              fill="#17243B"
            >
              Actual P = {pActual.toFixed(1)} kN
            </text>
            <text
              x="718"
              y="198"
              textAnchor="end"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="700"
              fill={isUnreliable ? '#B45309' : '#0F766E'}
            >
              {isUnreliable
                ? `Euler P_cr* = ${pEuler.toFixed(1)} kN (N/A)`
                : `Euler P_cr = ${pEuler.toFixed(1)} kN`}
            </text>
            <text
              x="452"
              y="214"
              fontSize="9.5"
              fill="#64748B"
            >
              {isUnreliable
                ? '*Theoretical Euler value exceeds elastic proportional limit.'
                : 'Vertical marker shows elastic bifurcation threshold P_cr.'}
            </text>
          </g>

          {/* Mandatory Non-Collapse / Illustrative Disclaimer Strip */}
          <rect
            x="14"
            y="238"
            width="732"
            height="28"
            rx="6"
            fill="#F6F9FF"
            stroke="#CBD5E1"
            strokeWidth="1"
          />
          <text
            x="380"
            y="256"
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="600"
            fill="#334155"
          >
            Illustrative first buckling mode (half-sine) — NOT a calculated post-buckling deformation or simulated structural collapse.
          </text>
        </svg>
      </div>
    </div>
  );
}

export function BridgeTrussBucklingPanel({
  result,
  materialId,
  trussAreaCm2,
  selectedMember,
  isSimplifiedMode,
  onSelectMember,
}: BridgeTrussBucklingPanelProps) {
  const [sectionShape, setSectionShape] =
    useState<CrossSectionShapeId>('solid-square');
  const [syncAreaWithTruss, setSyncAreaWithTruss] = useState<boolean>(true);
  const [squareSideMm, setSquareSideMm] = useState<number>(() =>
    Math.round(Math.sqrt(trussAreaCm2 * 100))
  );
  const [rectWidthMm, setRectWidthMm] = useState<number>(() =>
    Math.round(Math.sqrt((trussAreaCm2 * 100) / 2))
  );
  const [rectDepthMm, setRectDepthMm] = useState<number>(() =>
    Math.round(Math.sqrt((trussAreaCm2 * 100) / 2) * 2)
  );
  const [circleDiameterMm, setCircleDiameterMm] = useState<number>(() =>
    Math.round(Math.sqrt((4 * trussAreaCm2 * 100) / Math.PI))
  );
  const [lengthOverride, setLengthOverride] = useState<{
    readonly memberKey: string;
    readonly lengthM: number;
  } | null>(null);
  const [showBucklingDiagram, setShowBucklingDiagram] =
    useState<boolean>(true);
  const [showBucklingAssumptions, setShowBucklingAssumptions] =
    useState<boolean>(false);

  // All compression members in the active solved truss (sorted highest compression first)
  const compressionMembers = useMemo(() => {
    if (!result.valid) return [];
    return result.members
      .filter((m) => m.state === 'compression')
      .sort((a, b) => b.absForceKN - a.absForceKN);
  }, [result]);

  const activeMember = selectedMember ?? compressionMembers[0] ?? null;
  const activeMemberKey = activeMember
    ? `${activeMember.id}:${activeMember.label}:${activeMember.lengthM.toFixed(4)}`
    : '';
  const activeLengthOverrideM =
    lengthOverride && lengthOverride.memberKey === activeMemberKey
      ? lengthOverride.lengthM
      : null;

  const activeSectionInput: CrossSectionInput = useMemo(() => {
    if (syncAreaWithTruss) {
      return createSectionDimensionsForArea(sectionShape, trussAreaCm2, 2.0);
    }
    if (sectionShape === 'solid-square') {
      return {shape: 'solid-square', sideMm: squareSideMm};
    }
    if (sectionShape === 'solid-rectangle') {
      return {
        shape: 'solid-rectangle',
        widthMm: rectWidthMm,
        depthMm: rectDepthMm,
      };
    }
    return {shape: 'solid-circle', diameterMm: circleDiameterMm};
  }, [
    syncAreaWithTruss,
    sectionShape,
    trussAreaCm2,
    squareSideMm,
    rectWidthMm,
    rectDepthMm,
    circleDiameterMm,
  ]);

  const effectiveLengthInputM =
    activeLengthOverrideM ?? activeMember?.lengthM ?? 3.0;

  const bucklingResult = useMemo(() => {
    if (!result.valid || !activeMember) return null;
    return analyzeEulerBuckling({
      axialForceKN: activeMember.axialForceKN,
      lengthM: effectiveLengthInputM,
      materialId,
      section: activeSectionInput,
      effectiveLengthFactorK: DEFAULT_PINNED_EFFECTIVE_LENGTH_K,
    });
  }, [result.valid, activeMember, effectiveLengthInputM, materialId, activeSectionInput]);

  const equalAreaComparison = useMemo(() => {
    if (!result.valid || !activeMember || !bucklingResult?.section) return [];
    return compareEqualAreaCrossSections({
      areaCm2: bucklingResult.section.areaCm2,
      lengthM: effectiveLengthInputM,
      materialId,
      axialForceKN: activeMember.axialForceKN,
      effectiveLengthFactorK: DEFAULT_PINNED_EFFECTIVE_LENGTH_K,
    });
  }, [
    result.valid,
    activeMember,
    bucklingResult,
    effectiveLengthInputM,
    materialId,
  ]);

  if (!result.valid || !activeMember || !bucklingResult || !bucklingResult.section) {
    return null;
  }

  const handleSelectShape = (nextShape: CrossSectionShapeId) => {
    setSectionShape(nextShape);
    if (!syncAreaWithTruss) {
      // Pre-seed custom sliders smoothly from current truss area if switching shape
      const matched = createSectionDimensionsForArea(
        nextShape,
        trussAreaCm2,
        2.0
      );
      if (matched.shape === 'solid-square') {
        setSquareSideMm(Math.round(matched.sideMm));
      } else if (matched.shape === 'solid-rectangle') {
        setRectWidthMm(Math.round(matched.widthMm));
        setRectDepthMm(Math.round(matched.depthMm));
      } else {
        setCircleDiameterMm(Math.round(matched.diameterMm));
      }
    }
  };

  const handleToggleSyncArea = (shouldSync: boolean) => {
    setSyncAreaWithTruss(shouldSync);
    if (!shouldSync) {
      const current = createSectionDimensionsForArea(
        sectionShape,
        trussAreaCm2,
        2.0
      );
      if (current.shape === 'solid-square') {
        setSquareSideMm(Math.round(current.sideMm));
      } else if (current.shape === 'solid-rectangle') {
        setRectWidthMm(Math.round(current.widthMm));
        setRectDepthMm(Math.round(current.depthMm));
      } else {
        setCircleDiameterMm(Math.round(current.diameterMm));
      }
    }
  };

  const {failureAssessment, section} = bucklingResult;
  const verdictToneClass =
    failureAssessment.overallVerdict === 'fails-material-yield' ||
    failureAssessment.overallVerdict === 'fails-both-stress-and-buckling' ||
    failureAssessment.overallVerdict === 'fails-elastic-buckling' ||
    failureAssessment.overallVerdict === 'fails-allowable-stress'
      ? 'bg-[#FEF2F2] border-[#DC2626]/50'
      : failureAssessment.overallVerdict === 'unverified-inelastic-buckling' ||
          failureAssessment.overallVerdict === 'low-margin'
        ? 'bg-[#FEF6EB] border-[#F3A644]/70'
        : failureAssessment.overallVerdict === 'within-idealized-limits'
          ? 'bg-[#EAF8F7] border-[#16A6A0]/50'
          : 'bg-[#F6F9FF] border-[#CBD5E1]';

  const isLengthOverridden =
    activeLengthOverrideM !== null &&
    Math.abs(activeLengthOverrideM - activeMember.lengthM) > 0.01;

  return (
    <section
      aria-labelledby="euler-buckling-inspector-heading"
      className="rounded-xl border border-[#CBD5E1] bg-white p-4 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E6EBF2] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-[#315BE8]">
            <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Innovator Compression Stability Inspector · Euler Buckling</span>
          </div>
          <h4
            id="euler-buckling-inspector-heading"
            className="text-base sm:text-lg font-extrabold text-[#17243B]"
          >
            Column Stability: P_cr = π²EI / (KL)²
          </h4>
          <p className="text-xs text-[#475569] leading-relaxed max-w-2xl">
            Evaluate slender compression members under idealized pinned–pinned
            joints (K = 1.0). Passing an axial stress check (σ ≤ σ_allow) does{' '}
            <strong>not</strong> guarantee stability against sideways elastic
            buckling.
          </p>
        </div>

        <button
          type="button"
          aria-pressed={showBucklingDiagram}
          onClick={() => setShowBucklingDiagram((prev) => !prev)}
          className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
            showBucklingDiagram
              ? 'bg-[#F6F9FF] text-[#315BE8] border-[#315BE8]'
              : 'bg-white text-[#475569] border-[#E6EBF2]'
          }`}
        >
          {showBucklingDiagram
            ? 'Illustrative Buckling Diagram: On'
            : 'Illustrative Buckling Diagram: Off'}
        </button>
      </div>

      {/* Compression Member Quick-Select Bar */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#17243B]">
            Compression Members in Active Truss ({compressionMembers.length})
          </span>
          <span className="font-mono text-[11px] text-[#64748B]">
            {bucklingResult.boundaryConditionLabel}
          </span>
        </div>

        {compressionMembers.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {compressionMembers.map((m) => {
              const isChosen = m.id === activeMember.id;
              return (
                <button
                  key={`comp-${m.id}`}
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => onSelectMember(m.id)}
                  className={`min-h-[40px] px-2.5 py-1 rounded-md border text-[11px] font-mono tabular-nums font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                    isChosen
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                      : 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE] hover:border-[#315BE8]'
                  }`}
                >
                  {m.id} ({m.lengthM.toFixed(2)} m): −{m.absForceKN.toFixed(1)} kN
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[#64748B]">
            Add vertical or horizontal load to generate compression members for
            buckling analysis.
          </p>
        )}

        {bucklingResult.compressionState !== 'compression' &&
          compressionMembers.length > 0 && (
            <div className="rounded-lg bg-[#F6F9FF] border border-[#BFDBFE] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#17243B]">
                Currently inspecting <strong>{activeMember.id}</strong> (
                {bucklingResult.compressionState === 'tension'
                  ? 'Tension'
                  : 'Zero-Force'}
                ). Euler buckling only triggers in compression bars.
              </span>
              <button
                type="button"
                onClick={() => onSelectMember(compressionMembers[0].id)}
                className="min-h-[36px] px-3 py-1 rounded-md bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
              >
                Inspect Peak Compression ({compressionMembers[0].id})
              </button>
            </div>
          )}
      </div>

      {/* Controls Grid: Cross-Section Profile + Member Length Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Cross-Section Selection & Dimensions */}
        <div className="lg:col-span-7 rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#17243B]">
              Cross-Section Profile (Computed From Physical Dimensions)
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={syncAreaWithTruss}
                onClick={() => handleToggleSyncArea(true)}
                className={`min-h-[32px] px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                  syncAreaWithTruss
                    ? 'bg-[#315BE8] text-white border-[#315BE8]'
                    : 'bg-white text-[#475569] border-[#E6EBF2]'
                }`}
              >
                Match Truss Area ({trussAreaCm2} cm²)
              </button>
              <button
                type="button"
                aria-pressed={!syncAreaWithTruss}
                onClick={() => handleToggleSyncArea(false)}
                className={`min-h-[32px] px-2.5 py-1 rounded-md border text-[11px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                  !syncAreaWithTruss
                    ? 'bg-[#315BE8] text-white border-[#315BE8]'
                    : 'bg-white text-[#475569] border-[#E6EBF2]'
                }`}
              >
                Custom Dimensions
              </button>
            </div>
          </div>

          {/* Shape Selector */}
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {id: 'solid-square', label: 'Solid Square', formula: 'I = b⁴/12'},
                {
                  id: 'solid-rectangle',
                  label: 'Solid Rect.',
                  formula: 'I_min = hb³/12',
                },
                {
                  id: 'solid-circle',
                  label: 'Solid Circle',
                  formula: 'I = πd⁴/64',
                },
              ] as const
            ).map((opt) => {
              const isSelected = sectionShape === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelectShape(opt.id)}
                  className={`min-h-[46px] px-2.5 py-2 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] ${
                    isSelected
                      ? 'bg-[#17243B] text-white border-[#17243B]'
                      : 'bg-white text-[#17243B] border-[#E6EBF2] hover:border-[#315BE8]/50'
                  }`}
                >
                  <span className="block text-xs font-bold">{opt.label}</span>
                  <span
                    className={`block text-[10px] font-mono ${
                      isSelected ? 'text-white/85' : 'text-[#64748B]'
                    }`}
                  >
                    {opt.formula}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Dimension Controls (Editable in Custom Mode, Readout in Matched Mode) */}
          {!syncAreaWithTruss ? (
            <div className="space-y-3 pt-1">
              {sectionShape === 'solid-square' && (
                <SimulationSliderControl
                  id="buckling-square-side"
                  label="Square Side (b)"
                  value={squareSideMm}
                  min={20}
                  max={140}
                  step={2}
                  unit="mm"
                  helperText={`Area A = ${section.areaCm2.toFixed(2)} cm² · I = ${section.iMinCm4.toFixed(2)} cm⁴`}
                  onChange={setSquareSideMm}
                />
              )}
              {sectionShape === 'solid-rectangle' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <SimulationSliderControl
                    id="buckling-rect-width"
                    label="Width (b)"
                    value={rectWidthMm}
                    min={16}
                    max={120}
                    step={2}
                    unit="mm"
                    helperText="Thinner face controls weak axis"
                    onChange={setRectWidthMm}
                  />
                  <SimulationSliderControl
                    id="buckling-rect-depth"
                    label="Depth (h)"
                    value={rectDepthMm}
                    min={16}
                    max={160}
                    step={2}
                    unit="mm"
                    helperText={`Area A = ${section.areaCm2.toFixed(2)} cm²`}
                    onChange={setRectDepthMm}
                  />
                </div>
              )}
              {sectionShape === 'solid-circle' && (
                <SimulationSliderControl
                  id="buckling-circle-diameter"
                  label="Diameter (d)"
                  value={circleDiameterMm}
                  min={20}
                  max={150}
                  step={2}
                  unit="mm"
                  helperText={`Area A = ${section.areaCm2.toFixed(2)} cm² · r = d/4 = ${section.rMinMm.toFixed(1)} mm`}
                  onChange={setCircleDiameterMm}
                />
              )}
            </div>
          ) : (
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-3 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#17243B]">
                  Matched Geometry ({section.label}):
                </span>
                <span className="font-mono font-bold text-[#315BE8]">
                  {section.dimensionSummary} → A = {section.areaCm2.toFixed(2)} cm²
                </span>
              </div>
              <p className="text-[11px] text-[#475569] leading-relaxed">
                {section.axisNote}
              </p>
            </div>
          )}

          {/* Computed Section Properties Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-2">
              <div className="text-[#64748B]">Area (A)</div>
              <div className="font-mono font-bold tabular-nums text-[#17243B]">
                {section.areaCm2.toFixed(2)} cm²
              </div>
            </div>
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-2">
              <div className="text-[#64748B]">Weak I_min</div>
              <div className="font-mono font-bold tabular-nums text-[#1D4ED8]">
                {section.iMinCm4.toFixed(2)} cm⁴
              </div>
            </div>
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-2">
              <div className="text-[#64748B]">Strong I_max</div>
              <div className="font-mono font-bold tabular-nums text-[#17243B]">
                {section.iMaxCm4.toFixed(2)} cm⁴
              </div>
            </div>
            <div className="rounded-lg bg-white border border-[#E6EBF2] p-2">
              <div className="text-[#64748B]">Gyration r_min</div>
              <div className="font-mono font-bold tabular-nums text-[#17243B]">
                {section.rMinMm.toFixed(2)} mm
              </div>
            </div>
          </div>
        </div>

        {/* Right: Unsupported Length Explorer (1/L² law) */}
        <div className="lg:col-span-5 rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-bold text-[#17243B]">
              Unsupported Length Explorer (1/L² Law)
            </div>
            {isLengthOverridden && (
              <button
                type="button"
                onClick={() => setLengthOverride(null)}
                className="min-h-[30px] px-2 py-0.5 rounded-md bg-white border border-[#E6EBF2] hover:border-[#315BE8] text-[11px] font-semibold text-[#315BE8] inline-flex items-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8]"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Bar L ({activeMember.lengthM.toFixed(2)} m)</span>
              </button>
            )}
          </div>

          <SimulationSliderControl
            id="buckling-length-slider"
            label={`Unsupported Length (L) — ${activeMember.id}`}
            value={Number(effectiveLengthInputM.toFixed(2))}
            min={0.5}
            max={8.0}
            step={0.25}
            unit="m"
            helperText={
              isLengthOverridden
                ? `What-if override (actual truss bar is ${activeMember.lengthM.toFixed(2)} m; truss axial forces unchanged)`
                : 'Matches exact truss member length; halving L quadruples P_cr'
            }
            onChange={(val) =>
              setLengthOverride({memberKey: activeMemberKey, lengthM: val})
            }
          />

          <div className="rounded-lg bg-white border border-[#E6EBF2] p-3 space-y-1.5 text-xs">
            <div className="flex items-center justify-between font-mono tabular-nums">
              <span className="text-[#475569]">Effective Length (KL):</span>
              <span className="font-bold text-[#17243B]">
                {bucklingResult.effectiveLengthM.toFixed(2)} m
              </span>
            </div>
            <div className="flex items-center justify-between font-mono tabular-nums">
              <span className="text-[#475569]">Slenderness (λ = KL/r):</span>
              <span className="font-bold text-[#17243B]">
                {bucklingResult.slendernessRatio.toFixed(1)}
              </span>
            </div>
            <div className="flex items-center justify-between font-mono tabular-nums text-[11px]">
              <span className="text-[#64748B]">
                Material Bounds (λ_y / C_c):
              </span>
              <span className="text-[#475569]">
                {bucklingResult.material.yieldSlendernessLambdaY.toFixed(1)} /{' '}
                {bucklingResult.material.elasticTransitionSlendernessCc.toFixed(
                  1
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Optional Explanatory Buckling Mode SVG Visualization */}
      {showBucklingDiagram && (
        <IllustrativeBucklingSvg
          buckling={bucklingResult}
          memberLabel={`${activeMember.id} ${activeMember.label}`}
          isSimplifiedMode={isSimplifiedMode}
        />
      )}

      {/* Primary Stability Verdict & Applicability Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`rounded-xl border p-4 space-y-2 ${verdictToneClass}`}
      >
        <div className="flex items-start gap-2.5">
          {failureAssessment.overallVerdict === 'within-idealized-limits' ? (
            <ShieldCheck
              className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : failureAssessment.overallVerdict === 'low-margin' ||
            failureAssessment.overallVerdict ===
              'unverified-inelastic-buckling' ? (
            <AlertTriangle
              className="w-5 h-5 text-[#B86E14] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          ) : (
            <ShieldAlert
              className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5"
              aria-hidden="true"
            />
          )}
          <div className="space-y-1">
            <div className="text-sm font-bold text-[#17243B]">
              {failureAssessment.verdictHeadline}
            </div>
            <p className="text-xs sm:text-sm text-[#17243B]/90 leading-relaxed">
              {failureAssessment.verdictSummary}
            </p>
            <p className="text-xs text-[#475569] leading-relaxed">
              <strong>Euler Applicability ({bucklingResult.applicabilityHeadline}):</strong>{' '}
              {bucklingResult.applicabilityWarning}
            </p>
          </div>
        </div>
      </div>

      {/* Key Buckling Quantitative Readouts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] p-3 space-y-1">
          <div className="text-[11px] text-[#475569]">Actual Compression (P)</div>
          <div className="text-base sm:text-lg font-mono font-extrabold tabular-nums text-[#17243B]">
            {bucklingResult.appliedCompressionKN.toFixed(1)} kN
          </div>
          <div className="text-[11px] font-mono tabular-nums text-[#64748B]">
            σ = {bucklingResult.appliedCompressiveStressMPa.toFixed(1)} MPa
          </div>
        </div>

        <div className="rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] p-3 space-y-1">
          <div className="text-[11px] text-[#475569]">
            {bucklingResult.isEulerReliableCapacity
              ? 'Euler Critical Load (P_cr)'
              : 'Theoretical Euler P_cr*'}
          </div>
          <div
            className={`text-base sm:text-lg font-mono font-extrabold tabular-nums ${
              bucklingResult.isEulerReliableCapacity
                ? 'text-[#1D4ED8]'
                : 'text-[#B86E14]'
            }`}
          >
            {bucklingResult.theoreticalEulerLoadKN.toFixed(1)} kN
          </div>
          <div className="text-[11px] font-mono tabular-nums text-[#64748B]">
            {bucklingResult.isEulerReliableCapacity
              ? `σ_cr = ${bucklingResult.theoreticalEulerStressMPa.toFixed(1)} MPa`
              : 'Not a valid design capacity'}
          </div>
        </div>

        <div className="rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] p-3 space-y-1">
          <div className="text-[11px] text-[#475569]">Buckling Utilization</div>
          <div className="text-base sm:text-lg font-mono font-extrabold tabular-nums text-[#17243B]">
            {bucklingResult.bucklingUtilizationRatio !== null
              ? `${(bucklingResult.bucklingUtilizationRatio * 100).toFixed(0)}%`
              : 'N/A'}
          </div>
          <div className="text-[11px] text-[#64748B]">
            {bucklingResult.bucklingUtilizationRatio !== null
              ? 'P / P_cr (≥ 100% buckles)'
              : bucklingResult.compressionState !== 'compression'
                ? 'No compression load'
                : 'Outside elastic Euler domain'}
          </div>
        </div>

        <div className="rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] p-3 space-y-1">
          <div className="text-[11px] text-[#475569]">
            Buckling SF vs. Axial SF
          </div>
          <div
            className={`text-base sm:text-lg font-mono font-extrabold tabular-nums ${
              bucklingResult.bucklingSafetyFactor === null
                ? 'text-[#64748B]'
                : bucklingResult.bucklingSafetyFactor < 1.0
                  ? 'text-[#B91C1C]'
                  : bucklingResult.bucklingSafetyFactor < 2.0
                    ? 'text-[#B86E14]'
                    : 'text-[#0F766E]'
            }`}
          >
            {bucklingResult.bucklingSafetyFactor !== null
              ? `${bucklingResult.bucklingSafetyFactor.toFixed(2)}×`
              : 'Unverified'}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-[#64748B]">
            Axial SF:{' '}
            {bucklingResult.axialStressSafetyFactor !== null
              ? `${bucklingResult.axialStressSafetyFactor.toFixed(2)}×`
              : '—'}
          </div>
        </div>
      </div>

      {/* Explicit Four-Mode Failure Distinction Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
        <div className="rounded-lg border border-[#E6EBF2] bg-[#FAFBFD] p-3 space-y-1">
          <div className="font-bold text-[#17243B]">1. Axial Stress Limit</div>
          <div
            className={`font-mono font-bold ${
              failureAssessment.axialStressStatus === 'exceeds-allowable'
                ? 'text-[#B91C1C]'
                : 'text-[#0F766E]'
            }`}
          >
            {failureAssessment.axialStressStatus === 'unloaded'
              ? 'Not in compression'
              : failureAssessment.axialStressStatus === 'exceeds-allowable'
                ? 'EXCEEDS σ_allow'
                : `Within σ_allow (${bucklingResult.material.allowableStressMPa} MPa)`}
          </div>
          <div className="text-[11px] text-[#64748B]">
            Checks σ = P/A against allowable working stress only.
          </div>
        </div>

        <div className="rounded-lg border border-[#E6EBF2] bg-[#FAFBFD] p-3 space-y-1">
          <div className="font-bold text-[#17243B]">2. Material Yielding</div>
          <div
            className={`font-mono font-bold ${
              failureAssessment.materialYieldStatus === 'exceeds-yield'
                ? 'text-[#B91C1C]'
                : 'text-[#0F766E]'
            }`}
          >
            {failureAssessment.materialYieldStatus === 'unloaded'
              ? 'Not in compression'
              : failureAssessment.materialYieldStatus === 'exceeds-yield'
                ? 'EXCEEDS σ_y'
                : `Below σ_y (${bucklingResult.material.yieldStrengthMPa} MPa)`}
          </div>
          <div className="text-[11px] text-[#64748B]">
            Short/stocky columns crush/yield before elastic buckling.
          </div>
        </div>

        <div className="rounded-lg border border-[#E6EBF2] bg-[#FAFBFD] p-3 space-y-1">
          <div className="font-bold text-[#17243B]">3. Elastic Buckling</div>
          <div
            className={`font-mono font-bold ${
              failureAssessment.elasticBucklingStatus === 'buckling-predicted'
                ? 'text-[#B91C1C]'
                : failureAssessment.elasticBucklingStatus ===
                      'low-buckling-margin' ||
                    failureAssessment.elasticBucklingStatus ===
                      'euler-unreliable-inelastic'
                  ? 'text-[#B86E14]'
                  : failureAssessment.elasticBucklingStatus ===
                      'elastic-euler-within-margin'
                    ? 'text-[#0F766E]'
                    : 'text-[#475569]'
            }`}
          >
            {failureAssessment.elasticBucklingStatus === 'not-in-compression'
              ? 'N/A (not compressed)'
              : failureAssessment.elasticBucklingStatus ===
                  'euler-not-applicable-short'
                ? 'Euler N/A (short bar)'
                : failureAssessment.elasticBucklingStatus ===
                    'euler-unreliable-inelastic'
                  ? 'Unverified (inelastic)'
                  : failureAssessment.elasticBucklingStatus ===
                      'buckling-predicted'
                    ? 'BUCKLING PREDICTED'
                    : failureAssessment.elasticBucklingStatus ===
                        'low-buckling-margin'
                      ? 'Low margin (< 2.0×)'
                      : 'Within idealized Euler'}
          </div>
          <div className="text-[11px] text-[#64748B]">
            Governs slender bars (λ ≥ C_c) well below σ_y.
          </div>
        </div>

        <div className="rounded-lg border border-[#E6EBF2] bg-[#FAFBFD] p-3 space-y-1">
          <div className="font-bold text-[#17243B]">4. Unverified Modes</div>
          <div className="font-mono font-bold text-[#64748B]">
            Not Modeled ({failureAssessment.unverifiedFailureModes.length})
          </div>
          <div className="text-[11px] text-[#64748B]">
            Imperfections, eccentricity, residual stress, local wall buckling &amp;
            connections.
          </div>
        </div>
      </div>

      {/* Equal-Area Cross-Section Comparison Table */}
      <div className="rounded-xl border border-[#E6EBF2] bg-white overflow-hidden">
        <div className="px-4 py-3 bg-[#FAFBFD] border-b border-[#E6EBF2] space-y-1">
          <div className="text-xs font-bold text-[#17243B]">
            Why Same Area ≠ Same Buckling Strength (Equal Area A ={' '}
            {section.areaCm2.toFixed(2)} cm² · {bucklingResult.material.shortName}{' '}
            · L = {effectiveLengthInputM.toFixed(2)} m)
          </div>
          <p className="text-[11px] text-[#475569] leading-relaxed">
            Every profile below uses the <strong>exact same material, mass, cost, and cross-sectional area</strong>{' '}
            (identical axial stress σ = P/A), yet their buckling resistance varies
            by up to 3× because Euler capacity scales with the weakest second
            moment of area <strong>I_min</strong>, not area A alone.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6EBF2] bg-white text-[#475569]">
                <th scope="col" className="py-2.5 px-3 font-semibold whitespace-nowrap">
                  Profile (Same Area)
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold whitespace-nowrap">
                  Dimensions
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                  Weak I_min
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                  r_min
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                  λ = KL/r
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                  Euler P_cr
                </th>
                <th scope="col" className="py-2.5 px-3 font-semibold text-right whitespace-nowrap">
                  vs. Square
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6EBF2]">
              {equalAreaComparison.map((row) => (
                <tr key={row.id} className="bg-white hover:bg-[#FAFBFD]">
                  <td className="py-2 px-3 font-semibold text-[#17243B] whitespace-nowrap">
                    {row.label}
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-[#475569] whitespace-nowrap">
                    {row.dimensionSummary}
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-[#1D4ED8] font-semibold whitespace-nowrap">
                    {row.iMinCm4.toFixed(2)} cm⁴
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-[#17243B] whitespace-nowrap">
                    {row.rMinMm.toFixed(2)} mm
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-[#17243B] whitespace-nowrap">
                    {row.slendernessRatio.toFixed(1)}
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right font-bold text-[#17243B] whitespace-nowrap">
                    {row.applicability === 'elastic-euler-valid'
                      ? `${row.theoreticalEulerLoadKN.toFixed(1)} kN`
                      : `${row.theoreticalEulerLoadKN.toFixed(1)} kN*`}
                  </td>
                  <td className="py-2 px-3 font-mono tabular-nums text-right text-[#475569] whitespace-nowrap">
                    {row.relativeCapacityPercent.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collapsible Euler Buckling Assumptions & Scope Drawer */}
      <div className="border-t border-[#E6EBF2] pt-3">
        <button
          type="button"
          aria-expanded={showBucklingAssumptions}
          onClick={() => setShowBucklingAssumptions((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17243B] hover:text-[#315BE8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315BE8] rounded"
        >
          <Info className="w-3.5 h-3.5 text-[#315BE8]" aria-hidden="true" />
          <span>Euler Buckling Boundary Conditions, Assumptions &amp; Exclusions</span>
          {showBucklingAssumptions ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {showBucklingAssumptions && (
          <div className="mt-3 space-y-2.5 text-xs text-[#475569]">
            <ul className="space-y-1.5 leading-relaxed list-disc pl-5">
              {EULER_BUCKLING_ASSUMPTIONS.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="rounded-lg bg-[#FEF6EB] border border-[#F3A644]/60 p-2.5 text-[#92400E]">
              <strong>Unverified failure modes excluded from this check:</strong>{' '}
              {failureAssessment.unverifiedFailureModes.join('; ')}.
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
