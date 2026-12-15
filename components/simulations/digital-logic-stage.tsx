'use client';

/**
 * Genustride Learn — Interactive Digital Logic Circuit Schematic Stage (SVG)
 *
 * Crisp digital-electronics workbench visualization featuring:
 * - Standard ANSI/IEEE logic gate symbols (AND, OR, NOT, NAND, NOR, XOR, XNOR)
 * - Exact wire-to-port orthogonal PCB routing with fan-out junction dots
 * - Dual-encoded signal states (color + solid/dashed stroke + explicit 1/0 tags)
 * - Keyboard-focusable, clickable input switches right on the circuit board
 * - Illuminated output LEDs/indicators with binary state readouts
 * - Optional step-by-step signal tracing highlight for multi-gate circuits
 * - Simplified / reduced-motion static mode and zero inline styles
 */

import React, {useState} from 'react';
import type {AgeGroupId} from '@/lib/learning-taxonomy';
import type {
  Bit,
  CircuitEvaluationResult,
  CircuitGateNode,
  LogicCircuitDefinition,
  LogicGateType,
} from '@/lib/simulations/digital-logic-computing';

export interface DigitalLogicStageProps {
  tier: AgeGroupId;
  circuit: LogicCircuitDefinition;
  evaluation: CircuitEvaluationResult;
  activeTraceStep: number | null;
  isSimplifiedMode: boolean;
  reduceMotion: boolean;
  onToggleInput: (inputId: string) => void;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

const INPUT_EXIT_OFFSET_X = 44;
const OUTPUT_ENTRY_OFFSET_X = 36;
const GATE_INPUT_OFFSET_X = 44;
const GATE_INPUT_SPREAD_Y = 14;

function isInvertingGate(type: LogicGateType): boolean {
  return type === 'NOT' || type === 'NAND' || type === 'NOR' || type === 'XNOR';
}

function getGateOutputPort(gate: CircuitGateNode): Point {
  return {
    x: gate.x + (isInvertingGate(gate.type) ? 46 : 42),
    y: gate.y,
  };
}

function getGateInputPort(gate: CircuitGateNode, slotIndex: number): Point {
  if (gate.type === 'NOT') {
    return {x: gate.x - GATE_INPUT_OFFSET_X, y: gate.y};
  }
  const dy = slotIndex === 0 ? -GATE_INPUT_SPREAD_Y : GATE_INPUT_SPREAD_Y;
  return {x: gate.x - GATE_INPUT_OFFSET_X, y: gate.y + dy};
}

function buildOrthogonalWirePath(
  start: Point,
  end: Point,
  laneOffset: number
): {path: string; midPoint: Point} {
  const dx = end.x - start.x;
  if (Math.abs(end.y - start.y) < 1) {
    return {
      path: `M ${start.x} ${start.y} L ${end.x} ${end.y}`,
      midPoint: {x: (start.x + end.x) / 2, y: start.y},
    };
  }

  const rawMidX = start.x + dx * 0.5 + laneOffset;
  const clampedMidX = Math.max(
    start.x + 18,
    Math.min(end.x - 18, rawMidX)
  );

  return {
    path: `M ${start.x} ${start.y} L ${clampedMidX} ${start.y} L ${clampedMidX} ${end.y} L ${end.x} ${end.y}`,
    midPoint: {x: clampedMidX, y: (start.y + end.y) / 2},
  };
}

function GateSymbolShape({
  gate,
  outputBit,
  isHighlighted,
  isDimmed,
}: {
  gate: CircuitGateNode;
  outputBit: Bit;
  isHighlighted: boolean;
  isDimmed: boolean;
}) {
  const {x, y, type} = gate;
  const isHigh = outputBit === 1;
  const strokeColor = isHighlighted
    ? '#315BE8'
    : isHigh
      ? '#0F766E'
      : '#334155';
  const fillColor = isHighlighted
    ? '#EFF4FF'
    : isHigh
      ? '#EAF8F7'
      : '#FFFFFF';
  const strokeW = isHighlighted ? 2.8 : 2.2;

  return (
    <g opacity={isDimmed ? 0.42 : 1}>
      {/* Active trace focus ring */}
      {isHighlighted && (
        <rect
          x={x - 52}
          y={y - 38}
          width={106}
          height={76}
          rx={12}
          fill="none"
          stroke="#315BE8"
          strokeWidth={2}
          strokeDasharray="5 3"
        />
      )}

      {/* Input lead-in pins */}
      {type === 'NOT' ? (
        <line
          x1={x - 44}
          y1={y}
          x2={x - 30}
          y2={y}
          stroke="#475569"
          strokeWidth={2}
        />
      ) : (
        <>
          <line
            x1={x - 44}
            y1={y - 14}
            x2={x - 26}
            y2={y - 14}
            stroke="#475569"
            strokeWidth={2}
          />
          <line
            x1={x - 44}
            y1={y + 14}
            x2={x - 26}
            y2={y + 14}
            stroke="#475569"
            strokeWidth={2}
          />
        </>
      )}

      {/* Output lead-out stub */}
      <line
        x1={x + 34}
        y1={y}
        x2={x + (isInvertingGate(type) ? 46 : 42)}
        y2={y}
        stroke={isHigh ? '#16A6A0' : '#64748B'}
        strokeWidth={2}
      />

      {/* Gate body path by standard ANSI/IEEE symbol */}
      {(type === 'AND' || type === 'NAND') && (
        <path
          d={`M ${x - 34} ${y - 26} L ${x + 4} ${y - 26} A 26 26 0 0 1 ${x + 4} ${y + 26} L ${x - 34} ${y + 26} Z`}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
      )}

      {(type === 'OR' || type === 'NOR') && (
        <path
          d={`M ${x - 34} ${y - 26} Q ${x - 20} ${y} ${x - 34} ${y + 26} L ${x - 6} ${y + 26} Q ${x + 22} ${y + 24} ${x + 34} ${y} Q ${x + 22} ${y - 24} ${x - 6} ${y - 26} Z`}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
      )}

      {(type === 'XOR' || type === 'XNOR') && (
        <>
          <path
            d={`M ${x - 38} ${y - 25} Q ${x - 24} ${y} ${x - 38} ${y + 25}`}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinecap="round"
          />
          <path
            d={`M ${x - 31} ${y - 26} Q ${x - 17} ${y} ${x - 31} ${y + 26} L ${x - 4} ${y + 26} Q ${x + 22} ${y + 24} ${x + 34} ${y} Q ${x + 22} ${y - 24} ${x - 4} ${y - 26} Z`}
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
        </>
      )}

      {type === 'NOT' && (
        <path
          d={`M ${x - 30} ${y - 24} L ${x + 28} ${y} L ${x - 30} ${y + 24} Z`}
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />
      )}

      {/* Inversion bubble for NOT, NAND, NOR, XNOR */}
      {isInvertingGate(type) && (
        <circle
          cx={type === 'NOT' ? x + 34 : x + 40}
          cy={y}
          r={5.5}
          fill="#FFFFFF"
          stroke={strokeColor}
          strokeWidth={strokeW}
        />
      )}

      {/* Gate type code inside body */}
      <text
        x={type === 'NOT' ? x - 11 : x - 3}
        y={y + 4}
        textAnchor="middle"
        className="fill-[#17243B] text-[11px] font-mono font-extrabold select-none"
      >
        {type}
      </text>

      {/* Human-readable gate role sublabel below */}
      <text
        x={x}
        y={y + 42}
        textAnchor="middle"
        className="fill-[#475569] text-[10px] font-semibold select-none"
      >
        {gate.label}
      </text>
    </g>
  );
}

export function DigitalLogicStage({
  tier,
  circuit,
  evaluation,
  activeTraceStep,
  isSimplifiedMode,
  reduceMotion,
  onToggleInput,
}: DigitalLogicStageProps) {
  const [focusedInputId, setFocusedInputId] = useState<string | null>(null);

  const activeTraceGate =
    activeTraceStep !== null
      ? evaluation.gateTraces.find((t) => t.step === activeTraceStep) ?? null
      : null;

  // Map every signal source ID (input port or gate node) to its exit anchor coordinate
  const sourcePortMap = new Map<string, Point>();
  for (const inp of circuit.inputs) {
    sourcePortMap.set(inp.id, {x: inp.x + INPUT_EXIT_OFFSET_X, y: inp.y});
  }
  for (const gate of circuit.gates) {
    sourcePortMap.set(gate.id, getGateOutputPort(gate));
  }

  // Count fan-out per source ID to render PCB junction dots cleanly
  const sourceFanoutCount = new Map<string, number>();
  for (const gate of circuit.gates) {
    for (const refId of gate.inputs) {
      sourceFanoutCount.set(refId, (sourceFanoutCount.get(refId) ?? 0) + 1);
    }
  }
  for (const out of circuit.outputs) {
    sourceFanoutCount.set(
      out.sourceId,
      (sourceFanoutCount.get(out.sourceId) ?? 0) + 1
    );
  }

  interface WireSpec {
    readonly key: string;
    readonly sourceId: string;
    readonly targetId: string;
    readonly start: Point;
    readonly end: Point;
    readonly bit: Bit;
    readonly laneOffset: number;
    readonly isTraceHighlighted: boolean;
    readonly isTraceDimmed: boolean;
  }

  const wires: WireSpec[] = [];

  // Wires into gates
  circuit.gates.forEach((gate, gateIdx) => {
    const isThisGateTraced = activeTraceGate?.gateId === gate.id;
    gate.inputs.forEach((refId, slotIdx) => {
      const start = sourcePortMap.get(refId);
      if (!start) return;
      const end = getGateInputPort(gate, slotIdx);
      const bit: Bit = evaluation.wireValues[refId] ?? 0;

      // Deterministic lane staggering prevents overlapping vertical elbows in Full Adder / Half Adder
      const laneOffset =
        gate.inputs.length === 2 && gate.inputs[0] === gate.inputs[1]
          ? -12
          : (slotIdx === 0 ? -10 : 10) + ((gateIdx % 2) * 8 - 4);

      wires.push({
        key: `${refId}->${gate.id}:${slotIdx}`,
        sourceId: refId,
        targetId: gate.id,
        start,
        end,
        bit,
        laneOffset,
        isTraceHighlighted: isThisGateTraced,
        isTraceDimmed: activeTraceGate !== null && !isThisGateTraced,
      });
    });
  });

  // Wires into outputs
  circuit.outputs.forEach((out) => {
    const start = sourcePortMap.get(out.sourceId);
    if (!start) return;
    const end: Point = {x: out.x - OUTPUT_ENTRY_OFFSET_X, y: out.y};
    const bit: Bit = evaluation.wireValues[out.sourceId] ?? 0;
    const isSourceTraced = activeTraceGate?.gateId === out.sourceId;

    wires.push({
      key: `${out.sourceId}->OUT:${out.id}`,
      sourceId: out.sourceId,
      targetId: out.id,
      start,
      end,
      bit,
      laneOffset: 0,
      isTraceHighlighted: isSourceTraced,
      isTraceDimmed: activeTraceGate !== null && !isSourceTraced,
    });
  });

  const inputSummaryText = circuit.inputs
    .map((inp) => `${inp.label} is ${evaluation.inputValues[inp.id] === 1 ? 'ON (1)' : 'OFF (0)'}`)
    .join(', ');
  const outputSummaryText = circuit.outputs
    .map((out) => `${out.label} is ${evaluation.outputValues[out.id] === 1 ? 'ON (1)' : 'OFF (0)'}`)
    .join(', ');

  return (
    <div className="rounded-xl border border-[#E6EBF2] bg-[#F8FAFF] overflow-hidden">
      {/* Compact Schematic Legend Strip */}
      <div className="px-4 py-2.5 bg-white border-b border-[#E6EBF2] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E]">
            <span
              aria-hidden="true"
              className="inline-block w-5 h-0.5 bg-[#16A6A0] rounded-full"
            />
            <span>1 = ON (Signal High)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#475569]">
            <span
              aria-hidden="true"
              className="inline-block w-5 h-0 border-t-2 border-dashed border-[#94A3B8]"
            />
            <span>0 = OFF (Signal Low)</span>
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#475569]">
          Click or press Space on any switch to flip 0 / 1
        </span>
      </div>

      {/* Interactive SVG Circuit Schematic */}
      <div className="p-2 sm:p-4">
        <svg
          viewBox="0 0 720 380"
          role="group"
          aria-labelledby="digital-logic-stage-title"
          aria-describedby="digital-logic-stage-desc"
          className="w-full h-auto block select-none"
        >
          <title id="digital-logic-stage-title">
            {circuit.name} interactive digital logic circuit diagram
          </title>
          <desc id="digital-logic-stage-desc">
            Interactive circuit board with {circuit.inputs.length} binary input
            switch(es) ({inputSummaryText}), {circuit.gates.length} logic gate(s),
            and {circuit.outputs.length} output indicator(s) ({outputSummaryText}).
          </desc>

          {/* Subtle Blueprint Board Background & Schematic Grid */}
          <defs>
            <pattern
              id="logic-board-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="12" cy="12" r="1" fill="#CBD5E1" />
            </pattern>
          </defs>
          <rect
            x="8"
            y="8"
            width="704"
            height="364"
            rx="14"
            fill="#FFFFFF"
            stroke="#E2E8F0"
            strokeWidth="1.5"
          />
          {!isSimplifiedMode && (
            <rect
              x="16"
              y="16"
              width="688"
              height="348"
              rx="10"
              fill="url(#logic-board-grid)"
              opacity="0.55"
            />
          )}

          {/* Zone Column Labels */}
          <text
            x="76"
            y="34"
            textAnchor="middle"
            className="fill-[#475569] text-[10px] font-mono font-bold uppercase tracking-wider"
          >
            {tier === 'explorer' ? 'Switches (Inputs)' : 'Input Signals'}
          </text>
          <text
            x="360"
            y="34"
            textAnchor="middle"
            className="fill-[#475569] text-[10px] font-mono font-bold uppercase tracking-wider"
          >
            {tier === 'explorer' ? 'Decision Gate' : 'Logic Gate Network'}
          </text>
          <text
            x="634"
            y="34"
            textAnchor="middle"
            className="fill-[#475569] text-[10px] font-mono font-bold uppercase tracking-wider"
          >
            {tier === 'explorer' ? 'Output Light' : 'Output Signal'}
          </text>

          {/* Signal Wires Layer */}
          <g aria-hidden="true">
            {wires.map((wire) => {
              const {path} = buildOrthogonalWirePath(
                wire.start,
                wire.end,
                wire.laneOffset
              );
              const isHigh = wire.bit === 1;
              const strokeColor = wire.isTraceHighlighted
                ? isHigh
                  ? '#0F766E'
                  : '#315BE8'
                : isHigh
                  ? '#16A6A0'
                  : '#94A3B8';
              const strokeWidth = wire.isTraceHighlighted
                ? 4
                : isHigh
                  ? 3.2
                  : 2.2;

              return (
                <g key={wire.key} opacity={wire.isTraceDimmed ? 0.32 : 1}>
                  {/* Subtle halo under active HIGH wire in standard mode */}
                  {isHigh && !isSimplifiedMode && (
                    <path
                      d={path}
                      fill="none"
                      stroke="#16A6A0"
                      strokeWidth={7}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.16}
                    />
                  )}
                  <path
                    d={path}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={isHigh ? undefined : '6 4'}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Terminal contact dot at destination pin */}
                  <circle
                    cx={wire.end.x}
                    cy={wire.end.y}
                    r={3.2}
                    fill={strokeColor}
                  />
                </g>
              );
            })}

            {/* Fan-out junction dots on sources feeding 2+ connections */}
            {Array.from(sourceFanoutCount.entries()).map(([sourceId, count]) => {
              if (count < 2) return null;
              const pt = sourcePortMap.get(sourceId);
              if (!pt) return null;
              const isHigh = evaluation.wireValues[sourceId] === 1;
              return (
                <circle
                  key={`junction-${sourceId}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={4.2}
                  fill={isHigh ? '#16A6A0' : '#64748B'}
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
              );
            })}
          </g>

          {/* Logic Gates Layer */}
          <g>
            {circuit.gates.map((gate) => {
              const outBit: Bit = evaluation.wireValues[gate.id] ?? 0;
              const isHighlighted = activeTraceGate?.gateId === gate.id;
              const isDimmed =
                activeTraceGate !== null && activeTraceGate.gateId !== gate.id;

              return (
                <g key={gate.id}>
                  <GateSymbolShape
                    gate={gate}
                    outputBit={outBit}
                    isHighlighted={isHighlighted}
                    isDimmed={isDimmed}
                  />
                  {/* Output wire bit badge right beside gate output for multi-gate circuits */}
                  {circuit.gates.length > 1 && (
                    <g opacity={isDimmed ? 0.4 : 1}>
                      <rect
                        x={gate.x + 48}
                        y={gate.y - 22}
                        width={20}
                        height={16}
                        rx={4}
                        fill={outBit === 1 ? '#0F766E' : '#E2E8F0'}
                      />
                      <text
                        x={gate.x + 58}
                        y={gate.y - 10.5}
                        textAnchor="middle"
                        className={`text-[10px] font-mono font-bold select-none ${
                          outBit === 1 ? 'fill-white' : 'fill-[#334155]'
                        }`}
                      >
                        {outBit}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>

          {/* Interactive Input Switches Layer */}
          <g>
            {circuit.inputs.map((inp) => {
              const bit: Bit = evaluation.inputValues[inp.id] ?? 0;
              const isOn = bit === 1;
              const isFocused = focusedInputId === inp.id;
              const displayTitle =
                tier === 'explorer' && inp.everydayLabel
                  ? inp.everydayLabel
                  : inp.label;

              return (
                <g
                  key={inp.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isOn}
                  aria-label={`Toggle ${displayTitle}, currently ${isOn ? 'ON (1)' : 'OFF (0)'}`}
                  onClick={() => onToggleInput(inp.id)}
                  onFocus={() => setFocusedInputId(inp.id)}
                  onBlur={() => setFocusedInputId(null)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onToggleInput(inp.id);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  {/* Visible keyboard focus halo (WCAG 2.4.7 compliant) */}
                  {isFocused && (
                    <rect
                      x={inp.x - 48}
                      y={inp.y - 34}
                      width={96}
                      height={68}
                      rx={14}
                      fill="none"
                      stroke="#315BE8"
                      strokeWidth={2.8}
                    />
                  )}

                  {/* Switch housing card */}
                  <rect
                    x={inp.x - 42}
                    y={inp.y - 26}
                    width={84}
                    height={52}
                    rx={11}
                    fill={isOn ? '#EAF8F7' : '#F8FAFC'}
                    stroke={isOn ? '#16A6A0' : '#94A3B8'}
                    strokeWidth={isOn ? 2.2 : 1.6}
                  />

                  {/* Switch name */}
                  <text
                    x={inp.x}
                    y={inp.y - 9}
                    textAnchor="middle"
                    className="fill-[#17243B] text-[10px] font-bold select-none"
                  >
                    {displayTitle}
                  </text>

                  {/* Toggle track + sliding thumb + binary value */}
                  <rect
                    x={inp.x - 28}
                    y={inp.y + 1}
                    width={56}
                    height={19}
                    rx={9.5}
                    fill={isOn ? '#0F766E' : '#CBD5E1'}
                  />
                  <circle
                    cx={isOn ? inp.x + 18 : inp.x - 18}
                    cy={inp.y + 10.5}
                    r={7}
                    fill="#FFFFFF"
                  />
                  <text
                    x={isOn ? inp.x - 8 : inp.x + 9}
                    y={inp.y + 14}
                    textAnchor="middle"
                    className={`text-[10px] font-mono font-extrabold select-none ${
                      isOn ? 'fill-white' : 'fill-[#17243B]'
                    }`}
                  >
                    {isOn ? '1 ON' : '0 OFF'}
                  </text>

                  {/* Output terminal pin on right edge of switch */}
                  <circle
                    cx={inp.x + INPUT_EXIT_OFFSET_X}
                    cy={inp.y}
                    r={3.5}
                    fill={isOn ? '#16A6A0' : '#94A3B8'}
                  />
                </g>
              );
            })}
          </g>

          {/* Output Indicator Lamps Layer */}
          <g>
            {circuit.outputs.map((out) => {
              const bit: Bit = evaluation.outputValues[out.id] ?? 0;
              const isOn = bit === 1;
              const stateText =
                tier === 'explorer'
                  ? isOn
                    ? out.everydayOnLabel ?? 'ON (1)'
                    : out.everydayOffLabel ?? 'OFF (0)'
                  : isOn
                    ? 'HIGH (1)'
                    : 'LOW (0)';

              return (
                <g key={out.id}>
                  {/* Subtle amber glow halo when ON in normal mode */}
                  {isOn && !isSimplifiedMode && (
                    <circle
                      cx={out.x}
                      cy={out.y}
                      r={38}
                      fill="#F3A644"
                      opacity={0.18}
                      className={reduceMotion ? undefined : 'animate-pulse'}
                    />
                  )}

                  {/* Indicator lamp housing */}
                  <circle
                    cx={out.x}
                    cy={out.y}
                    r={28}
                    fill={isOn ? '#FEF3C7' : '#F1F5F9'}
                    stroke={isOn ? '#D97706' : '#94A3B8'}
                    strokeWidth={isOn ? 2.6 : 1.8}
                  />

                  {/* Inner lit bulb core */}
                  <circle
                    cx={out.x}
                    cy={out.y}
                    r={18}
                    fill={isOn ? '#F59E0B' : '#CBD5E1'}
                  />

                  {/* Crisp binary output numeral */}
                  <text
                    x={out.x}
                    y={out.y + 6}
                    textAnchor="middle"
                    className={`text-[18px] font-mono font-extrabold select-none ${
                      isOn ? 'fill-[#17243B]' : 'fill-[#334155]'
                    }`}
                  >
                    {bit}
                  </text>

                  {/* Output port name above lamp */}
                  <text
                    x={out.x}
                    y={out.y - 36}
                    textAnchor="middle"
                    className="fill-[#17243B] text-[11px] font-bold select-none"
                  >
                    {out.label}
                  </text>

                  {/* Output state label below lamp */}
                  <text
                    x={out.x}
                    y={out.y + 44}
                    textAnchor="middle"
                    className={`text-[10px] font-mono font-bold select-none ${
                      isOn ? 'fill-[#B45309]' : 'fill-[#475569]'
                    }`}
                  >
                    {stateText}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
}
