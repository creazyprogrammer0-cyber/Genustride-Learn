'use client';

/**
 * Genustride Learn — Function & Pattern Explorer Visual Stage
 *
 * Dual-mode, strictly deterministic SVG mathematical stage:
 * - Explorer (8–10): Input → Pattern Machine → Output visual block transformer
 *   plus clickable Pattern Staircase (zero algebraic variables or equations).
 * - Discoverer (11–13) & Innovator (14–16): True mathematical 2D coordinate
 *   plane mapped purely via worldToSvgPoint/computeClippedLineSegment with
 *   interactive plotted points, drop-lines, optional comparison reference line,
 *   rise/run slope triangle, and axis intercept markers.
 */

import React, {useState} from 'react';
import type {AgeGroupId} from '@/lib/learning-taxonomy';
import {
  EXPLORER_RULE_PRESETS,
  GRAPH_BOUNDS_STANDARD,
  GRAPH_PLOT_RECT,
  GRAPH_STAGE_H,
  GRAPH_STAGE_W,
  computeClippedLineSegment,
  formatLinearEquation,
  formatMathNumber,
  formatSignedDisplay,
  worldToSvgPoint,
  type FunctionPatternSnapshot,
  type MathematicalRule,
  type Point2D,
} from '@/lib/simulations/function-pattern-math';

export interface FunctionPatternStageProps {
  tier: AgeGroupId;
  snapshot: FunctionPatternSnapshot;
  onSelectPoint: (x: number) => void;
  showSlopeTriangle?: boolean;
  showIntercepts?: boolean;
  showReferenceLine?: boolean;
  referenceRule?: MathematicalRule | null;
  referenceLabel?: string;
  revealedPredictionPoint?: Point2D | null;
  axisLabels?: {x: string; y: string} | null;
}

const X_TICKS = [-8, -6, -4, -2, 2, 4, 6, 8] as const;
const Y_TICKS = [-10, -8, -6, -4, -2, 2, 4, 6, 8, 10] as const;
const X_GRID_LINES = [
  -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8,
] as const;
const Y_GRID_LINES = [
  -10, -9, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
] as const;

function ExplorerMachineStage({
  snapshot,
  onSelectPoint,
}: {
  snapshot: FunctionPatternSnapshot;
  onSelectPoint: (x: number) => void;
}) {
  const [focusedStairIdx, setFocusedStairIdx] = useState<number | null>(null);
  const inputCount = Math.max(0, Math.round(snapshot.activeInputX));
  const outputCount = Math.round(snapshot.activeOutputY);
  const {slope: m, intercept: b} = snapshot.rule;

  const matchedPreset = EXPLORER_RULE_PRESETS.find(
    (p) => p.rule.slope === m && p.rule.intercept === b
  );
  const machineTitle = matchedPreset
    ? matchedPreset.label
    : snapshot.explorerRuleText;

  // Render unit blocks in a clean 5-column grid inside a tray
  const renderInputBlocks = () => {
    const capped = Math.min(inputCount, 15);
    const blocks: React.ReactElement[] = [];
    const blockSize = 18;
    const gap = 5;
    const cols = 5;
    const startX = 48;
    const startY = 104;

    for (let i = 0; i < capped; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      blocks.push(
        <rect
          key={`in-b-${i}`}
          x={startX + col * (blockSize + gap)}
          y={startY + row * (blockSize + gap)}
          width={blockSize}
          height={blockSize}
          rx={4}
          fill="#315BE8"
          stroke="#1D43C6"
          strokeWidth={1.2}
        />
      );
    }
    return blocks;
  };

  // Render output blocks distinguishing "what stayed the same" vs "what changed"
  const renderOutputBlocks = () => {
    const startX = 524;
    const startY = 100;

    // Negative output case (e.g. Input 0, Subtract 1 -> -1)
    if (outputCount < 0) {
      return (
        <g>
          <rect
            x={startX}
            y={startY + 12}
            width={148}
            height={44}
            rx={8}
            fill="#FEF6EB"
            stroke="#F3A644"
            strokeWidth={1.5}
            strokeDasharray="4 3"
          />
          <text
            x={startX + 74}
            y={startY + 32}
            textAnchor="middle"
            fill="#92400E"
            fontSize={12}
            fontWeight={700}
          >
            {Math.abs(outputCount)} below zero
          </text>
          <text
            x={startX + 74}
            y={startY + 48}
            textAnchor="middle"
            fill="#64748B"
            fontSize={10}
          >
            ({formatSignedDisplay(outputCount)})
          </text>
        </g>
      );
    }

    // Addition rule (slope === 1, intercept > 0): original blue blocks + teal added blocks
    if (m === 1 && b > 0) {
      const added = Math.round(b);
      const total = Math.min(inputCount + added, 20);
      const blockSize = total > 15 ? 15 : 17;
      const gap = 4;
      const cols = 5;
      const blocks: React.ReactElement[] = [];

      for (let i = 0; i < total; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const isAdded = i >= inputCount;
        blocks.push(
          <rect
            key={`out-add-${i}`}
            x={startX + col * (blockSize + gap)}
            y={startY + row * (blockSize + gap)}
            width={blockSize}
            height={blockSize}
            rx={3.5}
            fill={isAdded ? '#16A6A0' : '#315BE8'}
            stroke={isAdded ? '#0F766E' : '#1D43C6'}
            strokeWidth={1.2}
          />
        );
      }
      return (
        <g>
          {blocks}
          <text
            x={598}
            y={192}
            textAnchor="middle"
            fill="#0F766E"
            fontSize={10.5}
            fontWeight={700}
          >
            {inputCount} original + {added} added
          </text>
        </g>
      );
    }

    // Subtraction rule (slope === 1, intercept < 0): remaining blue + crossed dashed removed block
    if (m === 1 && b < 0) {
      const removed = Math.abs(Math.round(b));
      const remaining = Math.max(0, inputCount - removed);
      const totalShown = Math.min(inputCount, 15);
      const blockSize = 17;
      const gap = 4;
      const cols = 5;
      const blocks: React.ReactElement[] = [];

      for (let i = 0; i < totalShown; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const bx = startX + col * (blockSize + gap);
        const by = startY + row * (blockSize + gap);
        const isRemoved = i >= remaining;
        if (isRemoved) {
          blocks.push(
            <g key={`out-sub-${i}`}>
              <rect
                x={bx}
                y={by}
                width={blockSize}
                height={blockSize}
                rx={3.5}
                fill="#FEF6EB"
                stroke="#F3A644"
                strokeWidth={1.3}
                strokeDasharray="3 2"
              />
              <line
                x1={bx + 3}
                y1={by + 3}
                x2={bx + blockSize - 3}
                y2={by + blockSize - 3}
                stroke="#D97706"
                strokeWidth={1.6}
              />
            </g>
          );
        } else {
          blocks.push(
            <rect
              key={`out-sub-${i}`}
              x={bx}
              y={by}
              width={blockSize}
              height={blockSize}
              rx={3.5}
              fill="#315BE8"
              stroke="#1D43C6"
              strokeWidth={1.2}
            />
          );
        }
      }
      return (
        <g>
          {blocks}
          <text
            x={598}
            y={192}
            textAnchor="middle"
            fill="#B45309"
            fontSize={10.5}
            fontWeight={700}
          >
            {remaining} left ({removed} taken away)
          </text>
        </g>
      );
    }

    // Multiplication rule (intercept === 0, slope === 2 or 3): show m equal horizontal groups!
    if (b === 0 && (m === 2 || m === 3)) {
      const groups = Math.round(m);
      const perGroup = Math.min(inputCount, 10);
      const groupFills = ['#315BE8', '#16A6A0', '#F3A644'];
      const groupStrokes = ['#1D43C6', '#0F766E', '#D97706'];
      const blockSize = perGroup > 7 ? 11 : 13;
      const gap = 3;
      const rowHeight = groups === 3 ? 25 : 34;

      return (
        <g>
          {Array.from({length: groups}).map((_, gIdx) => {
            const gy = startY + gIdx * rowHeight;
            return (
              <g key={`mul-grp-${gIdx}`}>
                <rect
                  x={startX - 4}
                  y={gy - 3}
                  width={156}
                  height={blockSize + 6}
                  rx={5}
                  fill="#F8FAFC"
                  stroke="#E2E8F0"
                  strokeWidth={1}
                />
                {Array.from({length: perGroup}).map((__, bIdx) => (
                  <rect
                    key={`mul-b-${gIdx}-${bIdx}`}
                    x={startX + bIdx * (blockSize + gap)}
                    y={gy}
                    width={blockSize}
                    height={blockSize}
                    rx={2.5}
                    fill={groupFills[gIdx]}
                    stroke={groupStrokes[gIdx]}
                    strokeWidth={1}
                  />
                ))}
              </g>
            );
          })}
          <text
            x={598}
            y={192}
            textAnchor="middle"
            fill="#0F766E"
            fontSize={10.5}
            fontWeight={700}
          >
            {groups} equal groups of {inputCount}
          </text>
        </g>
      );
    }

    // Generic positive output fallback
    const capped = Math.min(outputCount, 20);
    const blockSize = 15;
    const gap = 4;
    const cols = 5;
    return (
      <g>
        {Array.from({length: capped}).map((_, i) => (
          <rect
            key={`out-gen-${i}`}
            x={startX + (i % cols) * (blockSize + gap)}
            y={startY + Math.floor(i / cols) * (blockSize + gap)}
            width={blockSize}
            height={blockSize}
            rx={3}
            fill="#16A6A0"
          />
        ))}
      </g>
    );
  };

  // Determine staircase step jump label
  const stepJumpText =
    m > 0
      ? `+${formatMathNumber(m)} each step`
      : m < 0
        ? `−${formatMathNumber(Math.abs(m))} each step`
        : 'Stays the same';

  const maxRowOutput = Math.max(
    1,
    ...snapshot.tableRows.map((r) => Math.max(0, r.y))
  );

  return (
    <div className="rounded-xl border border-[#E6EBF2] bg-[#FAFBFD] overflow-hidden">
      <svg
        viewBox="0 0 720 380"
        className="w-full h-auto block select-none"
        role="group"
        aria-label={`Pattern machine showing input ${formatMathNumber(inputCount)}, rule ${machineTitle}, and output ${formatSignedDisplay(outputCount)}`}
      >
        <title>Pattern Number Machine</title>
        <desc>
          Interactive visual block machine applying the rule {machineTitle} to input{' '}
          {formatMathNumber(inputCount)} to produce output{' '}
          {formatSignedDisplay(outputCount)}, with five selectable pattern staircase columns below.
        </desc>
        {/* Subtle studio dot grid backdrop */}
        <rect x={0} y={0} width={720} height={380} fill="#FAFBFD" />

        {/* TOP STAGE TITLE */}
        <text
          x={24}
          y={24}
          fill="#475569"
          fontSize={12}
          fontWeight={700}
          letterSpacing="0.05em"
        >
          PATTERN NUMBER MACHINE · SAME RULE EVERY TIME
        </text>

        {/* LEFT INPUT TRAY */}
        <rect
          x={24}
          y={38}
          width={196}
          height={168}
          rx={14}
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth={1.5}
        />
        <rect
          x={24}
          y={38}
          width={196}
          height={32}
          rx={14}
          fill="#EEF3FF"
        />
        <rect x={24} y={56} width={196} height={14} fill="#EEF3FF" />
        <text
          x={122}
          y={59}
          textAnchor="middle"
          fill="#315BE8"
          fontSize={12}
          fontWeight={800}
          letterSpacing="0.06em"
        >
          INPUT NUMBER
        </text>
        <text
          x={122}
          y={94}
          textAnchor="middle"
          fill="#17243B"
          fontSize={24}
          fontWeight={800}
        >
          {formatMathNumber(inputCount)}
        </text>
        {inputCount === 0 ? (
          <text
            x={122}
            y={146}
            textAnchor="middle"
            fill="#64748B"
            fontSize={12}
          >
            0 starting blocks
          </text>
        ) : (
          renderInputBlocks()
        )}

        {/* ARROW: INPUT -> MACHINE */}
        <line
          x1={224}
          y1={122}
          x2={252}
          y2={122}
          stroke="#315BE8"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <polygon points="258,122 248,115 248,129" fill="#315BE8" />

        {/* CENTER PATTERN MACHINE */}
        <rect
          x={260}
          y={44}
          width={200}
          height={156}
          rx={16}
          fill="#FFFFFF"
          stroke="#17243B"
          strokeWidth={2}
        />
        <rect
          x={260}
          y={44}
          width={200}
          height={34}
          rx={14}
          fill="#17243B"
        />
        <rect x={260} y={64} width={200} height={14} fill="#17243B" />
        <text
          x={360}
          y={66}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize={11.5}
          fontWeight={800}
          letterSpacing="0.08em"
        >
          RULE MACHINE
        </text>
        {/* Machine indicator lights */}
        <circle cx={280} cy={61} r={3.5} fill="#16A6A0" />
        <circle cx={292} cy={61} r={3.5} fill="#F3A644" />

        <text
          x={360}
          y={114}
          textAnchor="middle"
          fill="#315BE8"
          fontSize={21}
          fontWeight={800}
        >
          {machineTitle}
        </text>
        <text
          x={360}
          y={140}
          textAnchor="middle"
          fill="#475569"
          fontSize={11.5}
          fontWeight={600}
        >
          Same rule every single time
        </text>
        <rect
          x={288}
          y={156}
          width={144}
          height={28}
          rx={8}
          fill="#EAF8F7"
          stroke="#16A6A0"
          strokeWidth={1.2}
        />
        <text
          x={360}
          y={174}
          textAnchor="middle"
          fill="#0F766E"
          fontSize={12}
          fontWeight={800}
        >
          {formatMathNumber(inputCount)} → {formatSignedDisplay(outputCount)}
        </text>

        {/* ARROW: MACHINE -> OUTPUT */}
        <line
          x1={464}
          y1={122}
          x2={492}
          y2={122}
          stroke="#16A6A0"
          strokeWidth={3}
          strokeLinecap="round"
        />
        <polygon points="498,122 488,115 488,129" fill="#16A6A0" />

        {/* RIGHT OUTPUT TRAY */}
        <rect
          x={500}
          y={38}
          width={196}
          height={168}
          rx={14}
          fill="#FFFFFF"
          stroke="#16A6A0"
          strokeWidth={1.8}
        />
        <rect
          x={500}
          y={38}
          width={196}
          height={32}
          rx={14}
          fill="#EAF8F7"
        />
        <rect x={500} y={56} width={196} height={14} fill="#EAF8F7" />
        <text
          x={598}
          y={59}
          textAnchor="middle"
          fill="#0F766E"
          fontSize={12}
          fontWeight={800}
          letterSpacing="0.06em"
        >
          OUTPUT NUMBER
        </text>
        <text
          x={598}
          y={94}
          textAnchor="middle"
          fill="#0F766E"
          fontSize={24}
          fontWeight={800}
        >
          {formatSignedDisplay(outputCount)}
        </text>
        {outputCount === 0 ? (
          <text
            x={598}
            y={146}
            textAnchor="middle"
            fill="#64748B"
            fontSize={12}
          >
            0 output blocks
          </text>
        ) : (
          renderOutputBlocks()
        )}

        {/* BOTTOM PATTERN STAIRCASE STRIP */}
        <rect
          x={24}
          y={224}
          width={672}
          height={140}
          rx={14}
          fill="#FFFFFF"
          stroke="#E6EBF2"
          strokeWidth={1.4}
        />
        <text
          x={42}
          y={246}
          fill="#17243B"
          fontSize={12}
          fontWeight={800}
        >
          Pattern Staircase (Click any column to test it)
        </text>
        <text
          x={678}
          y={246}
          textAnchor="end"
          fill="#0F766E"
          fontSize={12}
          fontWeight={700}
        >
          Pattern step: {stepJumpText}
        </text>

        {snapshot.tableRows.slice(0, 5).map((row, idx) => {
          const colW = 112;
          const gapX = 16;
          const x0 = 46 + idx * (colW + gapX);
          const isSelected = Math.abs(row.x - snapshot.activeInputX) < 1e-4;
          const barMaxH = 58;
          const barH =
            row.y > 0 ? Math.max(8, Math.round((row.y / maxRowOutput) * barMaxH)) : 4;
          const barY = 330 - barH;

          const isFocused = focusedStairIdx === idx;

          return (
            <g
              key={`stair-${row.index}`}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`Test input ${formatMathNumber(row.x)} which produces output ${formatSignedDisplay(row.y)}`}
              onClick={() => onSelectPoint(row.x)}
              onFocus={() => setFocusedStairIdx(idx)}
              onBlur={() => setFocusedStairIdx((prev) => (prev === idx ? null : prev))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPoint(row.x);
                }
              }}
              className="cursor-pointer outline-none"
            >
              {isFocused && (
                <rect
                  x={x0 - 3}
                  y={255}
                  width={colW + 6}
                  height={102}
                  rx={12}
                  fill="none"
                  stroke="#315BE8"
                  strokeWidth={2.5}
                  strokeDasharray="4 2"
                />
              )}
              <rect
                x={x0}
                y={258}
                width={colW}
                height={96}
                rx={10}
                fill={isSelected ? '#EEF3FF' : '#F8FAFC'}
                stroke={isSelected ? '#315BE8' : '#E2E8F0'}
                strokeWidth={isSelected ? 2 : 1}
              />
              {/* Tower bar */}
              <rect
                x={x0 + 34}
                y={barY}
                width={44}
                height={barH}
                rx={5}
                fill={isSelected ? '#315BE8' : '#16A6A0'}
              />
              {/* Output count above bar */}
              <text
                x={x0 + colW / 2}
                y={barY - 5}
                textAnchor="middle"
                fill={isSelected ? '#1D43C6' : '#0F766E'}
                fontSize={12.5}
                fontWeight={800}
              >
                {formatSignedDisplay(row.y)}
              </text>
              {/* Input label below bar */}
              <text
                x={x0 + colW / 2}
                y={346}
                textAnchor="middle"
                fill="#475569"
                fontSize={12}
                fontWeight={700}
              >
                In: {formatMathNumber(row.x)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function FunctionPatternStage({
  tier,
  snapshot,
  onSelectPoint,
  showSlopeTriangle = false,
  showIntercepts = false,
  showReferenceLine = false,
  referenceRule = null,
  referenceLabel,
  revealedPredictionPoint = null,
  axisLabels = null,
}: FunctionPatternStageProps) {
  const [focusedPointKey, setFocusedPointKey] = useState<string | null>(null);

  if (tier === 'explorer') {
    return (
      <ExplorerMachineStage snapshot={snapshot} onSelectPoint={onSelectPoint} />
    );
  }

  const bounds = GRAPH_BOUNDS_STANDARD;
  const rect = GRAPH_PLOT_RECT;
  const originSvg = worldToSvgPoint({x: 0, y: 0}, bounds, rect);

  const primaryLine = snapshot.lineSegment
    ? {
        start: worldToSvgPoint(snapshot.lineSegment.start, bounds, rect),
        end: worldToSvgPoint(snapshot.lineSegment.end, bounds, rect),
      }
    : null;

  const refClipped =
    showReferenceLine && referenceRule
      ? computeClippedLineSegment(referenceRule, bounds)
      : null;
  const refLineSvg = refClipped
    ? {
        start: worldToSvgPoint(refClipped.start, bounds, rect),
        end: worldToSvgPoint(refClipped.end, bounds, rect),
      }
    : null;

  const activePointInBounds =
    snapshot.activeInputX >= bounds.xMin &&
    snapshot.activeInputX <= bounds.xMax &&
    snapshot.activeOutputY >= bounds.yMin &&
    snapshot.activeOutputY <= bounds.yMax;
  const activePointSvg = activePointInBounds
    ? worldToSvgPoint(
        {x: snapshot.activeInputX, y: snapshot.activeOutputY},
        bounds,
        rect
      )
    : null;

  const clampBox = (val: number, min: number, max: number) =>
    Math.min(Math.max(val, min), max);

  const activePointLabel = `(${formatSignedDisplay(snapshot.activeInputX)}, ${formatSignedDisplay(snapshot.activeOutputY)})`;
  const activeBadgeW = Math.max(94, Math.ceil(activePointLabel.length * 7.6 + 20));
  const activeBadgeH = 24;
  const activeBadgePos = activePointSvg
    ? {
        x: clampBox(
          activePointSvg.x > rect.right - activeBadgeW - 18
            ? activePointSvg.x - activeBadgeW - 12
            : activePointSvg.x + 12,
          rect.left + 6,
          rect.right - activeBadgeW - 6
        ),
        y: clampBox(
          activePointSvg.y < rect.top + 38
            ? activePointSvg.y + 14
            : activePointSvg.y - activeBadgeH - 8,
          rect.top + 6,
          rect.bottom - activeBadgeH - 6
        ),
      }
    : null;

  const yIntInBounds =
    snapshot.yIntercept.y >= bounds.yMin && snapshot.yIntercept.y <= bounds.yMax;
  const yIntSvg = yIntInBounds
    ? worldToSvgPoint(snapshot.yIntercept, bounds, rect)
    : null;
  const yIntLabel = `b: (0, ${formatSignedDisplay(snapshot.yIntercept.y)})`;
  const yIntBadgeW = Math.max(96, Math.ceil(yIntLabel.length * 7 + 16));
  const yIntNearActive =
    yIntSvg !== null &&
    activePointSvg !== null &&
    Math.abs(yIntSvg.x - activePointSvg.x) < 28 &&
    Math.abs(yIntSvg.y - activePointSvg.y) < 32;
  const yIntBadgePos = yIntSvg
    ? {
        x: clampBox(
          yIntNearActive ? yIntSvg.x - yIntBadgeW - 10 : yIntSvg.x + 10,
          rect.left + 6,
          rect.right - yIntBadgeW - 6
        ),
        y: clampBox(yIntSvg.y - 11, rect.top + 6, rect.bottom - 26),
      }
    : null;

  const xIntInBounds =
    snapshot.xInterceptKind === 'single' &&
    snapshot.xInterceptX !== null &&
    snapshot.xInterceptX >= bounds.xMin &&
    snapshot.xInterceptX <= bounds.xMax;
  const xIntSvg =
    xIntInBounds && snapshot.xInterceptX !== null
      ? worldToSvgPoint({x: snapshot.xInterceptX, y: 0}, bounds, rect)
      : null;
  const xIntLabel =
    snapshot.xInterceptX !== null
      ? `x-int (${formatSignedDisplay(snapshot.xInterceptX)}, 0)`
      : '';
  const xIntBadgeW = Math.max(106, Math.ceil(xIntLabel.length * 6.9 + 16));
  const xIntBadgePos = xIntSvg
    ? {
        x: clampBox(
          xIntSvg.x - xIntBadgeW / 2,
          rect.left + 6,
          rect.right - xIntBadgeW - 6
        ),
        y: clampBox(xIntSvg.y - 28, rect.top + 6, rect.bottom - 26),
      }
    : null;

  const slopeTriSvg =
    tier === 'innovator' && showSlopeTriangle && snapshot.slopeTriangle
      ? {
          p1: worldToSvgPoint(snapshot.slopeTriangle.p1, bounds, rect),
          pCorner: worldToSvgPoint(
            snapshot.slopeTriangle.pCorner,
            bounds,
            rect
          ),
          p2: worldToSvgPoint(snapshot.slopeTriangle.p2, bounds, rect),
          run: snapshot.slopeTriangle.run,
          rise: snapshot.slopeTriangle.rise,
        }
      : null;

  const predPointInBounds =
    revealedPredictionPoint !== null &&
    revealedPredictionPoint.x >= bounds.xMin &&
    revealedPredictionPoint.x <= bounds.xMax &&
    revealedPredictionPoint.y >= bounds.yMin &&
    revealedPredictionPoint.y <= bounds.yMax;
  const predPointSvg =
    predPointInBounds && revealedPredictionPoint
      ? worldToSvgPoint(revealedPredictionPoint, bounds, rect)
      : null;

  const refDisplayLabel =
    referenceRule
      ? (referenceLabel ?? formatLinearEquation(referenceRule))
      : '';
  const refLegendW = Math.min(
    rect.right - rect.left - 24,
    Math.max(185, Math.ceil(refDisplayLabel.length * 7.2 + 44))
  );

  const xAxisTitle = axisLabels?.x ?? 'x (Input)';
  const yAxisTitle = axisLabels?.y ?? 'y (Output)';
  const stageAriaLabel =
    tier === 'innovator'
      ? `Interactive coordinate plane showing linear function ${snapshot.equationText} with active point ${activePointLabel}`
      : `Interactive coordinate grid showing rule ${snapshot.discovererRuleText} with active ordered pair ${activePointLabel}`;

  return (
    <div className="rounded-xl border border-[#E6EBF2] bg-[#F6F9FF] overflow-hidden">
      <svg
        viewBox={`0 0 ${GRAPH_STAGE_W} ${GRAPH_STAGE_H}`}
        className="w-full h-auto block select-none"
        role="group"
        aria-label={stageAriaLabel}
      >
        <title>
          {tier === 'innovator'
            ? `Coordinate Plane: ${snapshot.equationText}`
            : `Coordinate Grid: ${snapshot.discovererRuleText}`}
        </title>
        <desc>
          {stageAriaLabel}. Window x from −8 to 8 and y from −10 to 10. Use Tab to
          move across plotted points and press Enter or Space to inspect a coordinate pair.
        </desc>
        {/* Outer frame */}
        <rect
          x={0}
          y={0}
          width={GRAPH_STAGE_W}
          height={GRAPH_STAGE_H}
          fill="#F6F9FF"
        />

        {/* Crisp white coordinate plot paper */}
        <rect
          x={rect.left}
          y={rect.top}
          width={rect.right - rect.left}
          height={rect.bottom - rect.top}
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth={1.2}
        />

        {/* Vertical gridlines */}
        {X_GRID_LINES.map((gx) => {
          const sx = worldToSvgPoint({x: gx, y: 0}, bounds, rect).x;
          const isMajor = gx % 2 === 0;
          return (
            <line
              key={`gx-${gx}`}
              x1={sx}
              y1={rect.top}
              x2={sx}
              y2={rect.bottom}
              stroke={isMajor ? '#DCE5F2' : '#EEF2F8'}
              strokeWidth={isMajor ? 1.1 : 0.8}
            />
          );
        })}

        {/* Horizontal gridlines */}
        {Y_GRID_LINES.map((gy) => {
          const sy = worldToSvgPoint({x: 0, y: gy}, bounds, rect).y;
          const isMajor = gy % 2 === 0;
          return (
            <line
              key={`gy-${gy}`}
              x1={rect.left}
              y1={sy}
              x2={rect.right}
              y2={sy}
              stroke={isMajor ? '#DCE5F2' : '#EEF2F8'}
              strokeWidth={isMajor ? 1.1 : 0.8}
            />
          );
        })}

        {/* X-Axis & Y-Axis */}
        <line
          x1={rect.left}
          y1={originSvg.y}
          x2={rect.right}
          y2={originSvg.y}
          stroke="#17243B"
          strokeWidth={1.8}
        />
        <line
          x1={originSvg.x}
          y1={rect.top}
          x2={originSvg.x}
          y2={rect.bottom}
          stroke="#17243B"
          strokeWidth={1.8}
        />

        {/* Axis arrowheads */}
        <polygon
          points={`${rect.right + 6},${originSvg.y} ${rect.right - 2},${originSvg.y - 4.5} ${rect.right - 2},${originSvg.y + 4.5}`}
          fill="#17243B"
        />
        <polygon
          points={`${originSvg.x},${rect.top - 6} ${originSvg.x - 4.5},${rect.top + 2} ${originSvg.x + 4.5},${rect.top + 2}`}
          fill="#17243B"
        />

        {/* X-axis tick marks & labels */}
        {X_TICKS.map((tx) => {
          const pt = worldToSvgPoint({x: tx, y: 0}, bounds, rect);
          return (
            <g key={`xt-${tx}`}>
              <line
                x1={pt.x}
                y1={originSvg.y - 3.5}
                x2={pt.x}
                y2={originSvg.y + 3.5}
                stroke="#17243B"
                strokeWidth={1.3}
              />
              <text
                x={pt.x}
                y={originSvg.y + 17}
                textAnchor="middle"
                fill="#475569"
                fontSize={12}
                fontWeight={600}
                fontFamily="monospace"
              >
                {formatSignedDisplay(tx)}
              </text>
            </g>
          );
        })}

        {/* Y-axis tick marks & labels */}
        {Y_TICKS.map((ty) => {
          const pt = worldToSvgPoint({x: 0, y: ty}, bounds, rect);
          return (
            <g key={`yt-${ty}`}>
              <line
                x1={originSvg.x - 3.5}
                y1={pt.y}
                x2={originSvg.x + 3.5}
                y2={pt.y}
                stroke="#17243B"
                strokeWidth={1.3}
              />
              <text
                x={originSvg.x - 8}
                y={pt.y + 4}
                textAnchor="end"
                fill="#475569"
                fontSize={12}
                fontWeight={600}
                fontFamily="monospace"
              >
                {formatSignedDisplay(ty)}
              </text>
            </g>
          );
        })}

        {/* Origin (0, 0) label */}
        <text
          x={originSvg.x - 7}
          y={originSvg.y + 15}
          textAnchor="end"
          fill="#64748B"
          fontSize={11.5}
          fontWeight={700}
          fontFamily="monospace"
        >
          0
        </text>

        {/* Axis Titles */}
        <text
          x={rect.right}
          y={rect.bottom + 28}
          textAnchor="end"
          fill="#17243B"
          fontSize={13}
          fontWeight={700}
        >
          {xAxisTitle} →
        </text>
        <text
          x={rect.left}
          y={rect.top - 11}
          textAnchor="start"
          fill="#17243B"
          fontSize={13}
          fontWeight={700}
        >
          ↑ {yAxisTitle}
        </text>

        {/* Optional Reference / Previous Comparison Line */}
        {refLineSvg && referenceRule && (
          <g>
            <line
              x1={refLineSvg.start.x}
              y1={refLineSvg.start.y}
              x2={refLineSvg.end.x}
              y2={refLineSvg.end.y}
              stroke="#94A3B8"
              strokeWidth={2}
              strokeDasharray="7 5"
              strokeLinecap="round"
            />
            <rect
              x={rect.left + 10}
              y={rect.top + 10}
              width={refLegendW}
              height={26}
              rx={6}
              fill="#FFFFFF"
              fillOpacity={0.94}
              stroke="#CBD5E1"
              strokeWidth={1}
            />
            <line
              x1={rect.left + 18}
              y1={rect.top + 23}
              x2={rect.left + 38}
              y2={rect.top + 23}
              stroke="#64748B"
              strokeWidth={2}
              strokeDasharray="5 3"
            />
            <text
              x={rect.left + 44}
              y={rect.top + 27}
              fill="#475569"
              fontSize={11.5}
              fontWeight={700}
              fontFamily="monospace"
            >
              {refDisplayLabel}
            </text>
          </g>
        )}

        {/* Primary Function Line */}
        {primaryLine && (
          <line
            x1={primaryLine.start.x}
            y1={primaryLine.start.y}
            x2={primaryLine.end.x}
            y2={primaryLine.end.y}
            stroke="#315BE8"
            strokeWidth={3}
            strokeLinecap="round"
          />
        )}

        {/* Innovator Rise / Run Slope Triangle */}
        {slopeTriSvg && (() => {
          const runText = `run +${formatMathNumber(slopeTriSvg.run)}`;
          const riseText = `rise ${slopeTriSvg.rise > 0 ? '+' : ''}${formatSignedDisplay(slopeTriSvg.rise)}`;
          const runBoxW = Math.max(62, Math.ceil(runText.length * 7 + 12));
          const riseBoxW = Math.max(74, Math.ceil(riseText.length * 7 + 12));
          const boxH = 19;
          const runBoxX = clampBox(
            (slopeTriSvg.p1.x + slopeTriSvg.pCorner.x) / 2 - runBoxW / 2,
            rect.left + 4,
            rect.right - runBoxW - 4
          );
          const runBoxY = clampBox(
            slopeTriSvg.p1.y + (slopeTriSvg.rise >= 0 ? 6 : -boxH - 6),
            rect.top + 4,
            rect.bottom - boxH - 4
          );
          const riseBoxX = clampBox(
            slopeTriSvg.pCorner.x > rect.right - riseBoxW - 14
              ? slopeTriSvg.pCorner.x - riseBoxW - 6
              : slopeTriSvg.pCorner.x + 6,
            rect.left + 4,
            rect.right - riseBoxW - 4
          );
          const riseBoxY = clampBox(
            (slopeTriSvg.pCorner.y + slopeTriSvg.p2.y) / 2 - boxH / 2,
            rect.top + 4,
            rect.bottom - boxH - 4
          );

          return (
            <g>
              {/* Shaded right triangle body */}
              <polygon
                points={`${slopeTriSvg.p1.x},${slopeTriSvg.p1.y} ${slopeTriSvg.pCorner.x},${slopeTriSvg.pCorner.y} ${slopeTriSvg.p2.x},${slopeTriSvg.p2.y}`}
                fill="#16A6A0"
                fillOpacity={0.12}
              />
              {/* Horizontal run leg */}
              <line
                x1={slopeTriSvg.p1.x}
                y1={slopeTriSvg.p1.y}
                x2={slopeTriSvg.pCorner.x}
                y2={slopeTriSvg.pCorner.y}
                stroke="#0F766E"
                strokeWidth={2.2}
                strokeDasharray="4 3"
              />
              {/* Vertical rise leg */}
              <line
                x1={slopeTriSvg.pCorner.x}
                y1={slopeTriSvg.pCorner.y}
                x2={slopeTriSvg.p2.x}
                y2={slopeTriSvg.p2.y}
                stroke="#D97706"
                strokeWidth={2.2}
                strokeDasharray="4 3"
              />
              {/* Run label (clamped inside plot viewport) */}
              <rect
                x={runBoxX}
                y={runBoxY}
                width={runBoxW}
                height={boxH}
                rx={4}
                fill="#FFFFFF"
                fillOpacity={0.95}
                stroke="#16A6A0"
                strokeWidth={0.9}
              />
              <text
                x={runBoxX + runBoxW / 2}
                y={runBoxY + 13}
                textAnchor="middle"
                fill="#0F766E"
                fontSize={11}
                fontWeight={800}
                fontFamily="monospace"
              >
                {runText}
              </text>
              {/* Rise label (clamped inside plot viewport) */}
              <rect
                x={riseBoxX}
                y={riseBoxY}
                width={riseBoxW}
                height={boxH}
                rx={4}
                fill="#FFFFFF"
                fillOpacity={0.95}
                stroke="#F3A644"
                strokeWidth={0.9}
              />
              <text
                x={riseBoxX + riseBoxW / 2}
                y={riseBoxY + 13}
                textAnchor="middle"
                fill="#B45309"
                fontSize={11}
                fontWeight={800}
                fontFamily="monospace"
              >
                {riseText}
              </text>
            </g>
          );
        })()}

        {/* Discoverer Origin Proportionality Visual Cue */}
        {tier === 'discoverer' && (
          <g>
            <circle
              cx={originSvg.x}
              cy={originSvg.y}
              r={9}
              fill={snapshot.isProportional ? '#16A6A0' : 'none'}
              fillOpacity={snapshot.isProportional ? 0.18 : 0}
              stroke={snapshot.isProportional ? '#16A6A0' : '#94A3B8'}
              strokeWidth={snapshot.isProportional ? 2 : 1.2}
              strokeDasharray={snapshot.isProportional ? undefined : '3 2'}
            />
          </g>
        )}

        {/* Intercept Markers (Innovator toggle OR Discoverer y-intercept visual cue) */}
        {(showIntercepts || tier === 'discoverer') && yIntSvg && yIntBadgePos && (
          <g>
            <circle
              cx={yIntSvg.x}
              cy={yIntSvg.y}
              r={7.5}
              fill="#EAF8F7"
              stroke="#0F766E"
              strokeWidth={2.2}
            />
            <rect
              x={yIntBadgePos.x}
              y={yIntBadgePos.y}
              width={yIntBadgeW}
              height={20}
              rx={5}
              fill="#FFFFFF"
              fillOpacity={0.95}
              stroke="#16A6A0"
              strokeWidth={1}
            />
            <text
              x={yIntBadgePos.x + yIntBadgeW / 2}
              y={yIntBadgePos.y + 13.5}
              textAnchor="middle"
              fill="#0F766E"
              fontSize={11}
              fontWeight={800}
              fontFamily="monospace"
            >
              {yIntLabel}
            </text>
          </g>
        )}

        {tier === 'innovator' &&
          showIntercepts &&
          xIntSvg &&
          xIntBadgePos &&
          snapshot.xInterceptX !== null &&
          Math.abs(snapshot.xInterceptX) > 1e-4 && (
            <g>
              <polygon
                points={`${xIntSvg.x},${xIntSvg.y - 7} ${xIntSvg.x + 7},${xIntSvg.y} ${xIntSvg.x},${xIntSvg.y + 7} ${xIntSvg.x - 7},${xIntSvg.y}`}
                fill="#FEF6EB"
                stroke="#D97706"
                strokeWidth={2}
              />
              <rect
                x={xIntBadgePos.x}
                y={xIntBadgePos.y}
                width={xIntBadgeW}
                height={20}
                rx={5}
                fill="#FFFFFF"
                fillOpacity={0.95}
                stroke="#F3A644"
                strokeWidth={1}
              />
              <text
                x={xIntBadgePos.x + xIntBadgeW / 2}
                y={xIntBadgePos.y + 13.5}
                textAnchor="middle"
                fill="#B45309"
                fontSize={11}
                fontWeight={800}
                fontFamily="monospace"
              >
                {xIntLabel}
              </text>
            </g>
          )}

        {/* Active Test Point Projection Drop-Lines */}
        {activePointSvg && (
          <g>
            <line
              x1={activePointSvg.x}
              y1={activePointSvg.y}
              x2={activePointSvg.x}
              y2={originSvg.y}
              stroke="#315BE8"
              strokeWidth={1.3}
              strokeOpacity={0.5}
              strokeDasharray="4 4"
            />
            <line
              x1={activePointSvg.x}
              y1={activePointSvg.y}
              x2={originSvg.x}
              y2={activePointSvg.y}
              stroke="#315BE8"
              strokeWidth={1.3}
              strokeOpacity={0.5}
              strokeDasharray="4 4"
            />
          </g>
        )}

        {/* Interactive Plotted Table Points */}
        {snapshot.tableRows.map((row) => {
          if (!row.isWithinGraphBounds) return null;
          const ptSvg = worldToSvgPoint({x: row.x, y: row.y}, bounds, rect);
          const isCurrent = Math.abs(row.x - snapshot.activeInputX) < 1e-4;
          const ptKey = `pt-${row.index}-${row.x}`;
          const isFocused = focusedPointKey === ptKey;
          return (
            <g
              key={ptKey}
              role="button"
              tabIndex={0}
              aria-pressed={isCurrent}
              aria-label={`Ordered pair (${formatSignedDisplay(row.x)}, ${formatSignedDisplay(row.y)}) — press Enter or click to inspect`}
              onClick={() => onSelectPoint(row.x)}
              onFocus={() => setFocusedPointKey(ptKey)}
              onBlur={() =>
                setFocusedPointKey((prev) => (prev === ptKey ? null : prev))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPoint(row.x);
                }
              }}
              className="cursor-pointer outline-none"
            >
              {/* Generous invisible hit area for touch/click accessibility */}
              <circle cx={ptSvg.x} cy={ptSvg.y} r={16} fill="transparent" />
              {isFocused && (
                <circle
                  cx={ptSvg.x}
                  cy={ptSvg.y}
                  r={12}
                  fill="none"
                  stroke="#315BE8"
                  strokeWidth={2.4}
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx={ptSvg.x}
                cy={ptSvg.y}
                r={isCurrent ? 6.5 : 5.2}
                fill={isCurrent ? '#315BE8' : '#FFFFFF'}
                stroke="#315BE8"
                strokeWidth={2.4}
              />
            </g>
          );
        })}

        {/* Revealed Numeric Prediction Point */}
        {predPointSvg && revealedPredictionPoint && (
          <g>
            <circle
              cx={predPointSvg.x}
              cy={predPointSvg.y}
              r={9.5}
              fill="#F3A644"
              fillOpacity={0.25}
              stroke="#D97706"
              strokeWidth={2.2}
            />
            <circle cx={predPointSvg.x} cy={predPointSvg.y} r={3.5} fill="#D97706" />
          </g>
        )}

        {/* Prominent Active Test Point & Coordinate Callout */}
        {activePointSvg && activeBadgePos ? (
          <g>
            <circle
              cx={activePointSvg.x}
              cy={activePointSvg.y}
              r={10.5}
              fill="#315BE8"
              fillOpacity={0.16}
            />
            <circle
              cx={activePointSvg.x}
              cy={activePointSvg.y}
              r={6}
              fill="#315BE8"
              stroke="#FFFFFF"
              strokeWidth={2}
            />
            <rect
              x={activeBadgePos.x}
              y={activeBadgePos.y}
              width={activeBadgeW}
              height={activeBadgeH}
              rx={6}
              fill="#17243B"
            />
            <text
              x={activeBadgePos.x + activeBadgeW / 2}
              y={activeBadgePos.y + 16}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize={12}
              fontWeight={800}
              fontFamily="monospace"
            >
              {activePointLabel}
            </text>
          </g>
        ) : (
          <g>
            <rect
              x={rect.right - 270}
              y={rect.top + 10}
              width={260}
              height={28}
              rx={6}
              fill="#FEF6EB"
              stroke="#F3A644"
              strokeWidth={1.2}
            />
            <text
              x={rect.right - 140}
              y={rect.top + 28}
              textAnchor="middle"
              fill="#92400E"
              fontSize={11.5}
              fontWeight={700}
            >
              Point {activePointLabel} outside window
            </text>
          </g>
        )}

        {/* Footer Legend Strip */}
        <text
          x={rect.left}
          y={GRAPH_STAGE_H - 12}
          fill="#64748B"
          fontSize={11.5}
          fontWeight={600}
        >
          Click or Tab to any plotted point · Window x ∈ [−8, 8], y ∈ [−10, 10]
        </text>
      </svg>
    </div>
  );
}
