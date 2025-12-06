"use client";

import { cn } from "@/src/lib/utils";
import type { CPURegisters } from "@/src/lib/types";
import { createRegisterIndex, createRegisterValue, type RegisterIndex, type RegisterValue } from "./types";

interface CPURegistersDisplayProps {
  readonly registers: CPURegisters;
  readonly highlightedIndex?: RegisterIndex | null;
  readonly isClearing?: boolean;
  readonly previousValues?: CPURegisters | null;
}

const REGISTER_WIDTH = 36;
const REGISTER_HEIGHT = 20;
const SPACING = 4;
const REGISTERS_PER_ROW = 4;

// State object to replace multiple boolean parameters
interface RegisterCellState {
  readonly isHighlighted: boolean;
  readonly isClearing: boolean;
  readonly hasNewValue: boolean;
  readonly isActive: boolean;
  readonly isEmpty: boolean;
}

function formatRegisterValue(value: RegisterValue, isEmpty: boolean): string {
  if (isEmpty) return "0x--";
  return `0x${value.toString(16).padStart(2, "0").toUpperCase()}`;
}

function getColor(state: RegisterCellState): string {
  if (state.isHighlighted) return "#22c55e";
  if (state.hasNewValue) return "#3b82f6";
  return "currentColor";
}

function getFillOpacity(state: RegisterCellState): number {
  if (state.isClearing) return 0.05;
  if (state.isActive) return 0.3;
  return 0.1;
}

function getRectClasses(state: RegisterCellState): string {
  return cn(
    "transition-all duration-200",
    state.isClearing && "animate-pulse",
    state.hasNewValue && !state.isHighlighted && "animate-[pulse_0.5s_ease-in-out]"
  );
}

function getLabelClasses(state: RegisterCellState): string {
  return cn("fill-muted-foreground text-[7px] transition-opacity duration-200", state.isClearing && "opacity-30");
}

function getValueClasses(state: RegisterCellState): string {
  return cn(
    "fill-foreground text-[8px] font-mono transition-all duration-200",
    state.isClearing && "opacity-30",
    state.hasNewValue && !state.isClearing && "fill-blue-500"
  );
}

function calculatePosition(index: RegisterIndex): { xPos: number; yPos: number } {
  const row = Math.floor(index / REGISTERS_PER_ROW);
  const col = index % REGISTERS_PER_ROW;
  return {
    xPos: col * (REGISTER_WIDTH + SPACING),
    yPos: row * (REGISTER_HEIGHT + SPACING),
  };
}

function getStrokeStyle(state: RegisterCellState): { opacity: number; width: number } {
  return { opacity: state.isActive ? 1 : 0.3, width: state.isActive ? 1.5 : 0.5 };
}

interface RegisterCellProps {
  readonly value: RegisterValue;
  readonly index: RegisterIndex;
  readonly state: RegisterCellState;
}

function RegisterCell({ value, index, state }: RegisterCellProps) {
  const { xPos, yPos } = calculatePosition(index);
  const color = getColor(state);
  const stroke = getStrokeStyle(state);

  return (
    <g transform={`translate(${String(xPos)}, ${String(yPos)})`}>
      <rect
        x={0}
        y={0}
        width={REGISTER_WIDTH}
        height={REGISTER_HEIGHT}
        rx={2}
        fill={color}
        fillOpacity={getFillOpacity(state)}
        stroke={color}
        strokeOpacity={stroke.opacity}
        strokeWidth={stroke.width}
        className={getRectClasses(state)}
      />
      <text x={3} y={8} className={getLabelClasses(state)}>
        R{index}
      </text>
      <text x={REGISTER_WIDTH / 2 + 4} y={15} textAnchor="middle" className={getValueClasses(state)}>
        {formatRegisterValue(value, state.isEmpty)}
      </text>
    </g>
  );
}

function getSectionLabelClasses(isClearing: boolean): string {
  return cn("fill-muted-foreground text-[9px] transition-opacity duration-200", isClearing && "opacity-50");
}

function createCellState(
  isHighlighted: boolean,
  isClearing: boolean,
  hasNewValue: boolean
): RegisterCellState {
  const isActive = isHighlighted || hasNewValue;
  return {
    isHighlighted,
    isClearing,
    hasNewValue,
    isActive,
    isEmpty: false, // Will be set based on value
  };
}

export function CPURegistersDisplay({
  registers,
  highlightedIndex = null,
  isClearing = false,
  previousValues = null,
}: CPURegistersDisplayProps) {
  return (
    <g transform="translate(10, 75)">
      <text x={0} y={-4} className={getSectionLabelClasses(isClearing)}>
        Registers {isClearing && "(clearing...)"}
      </text>

      {registers.map((rawValue, idx) => {
        const index = createRegisterIndex(idx);
        const value = createRegisterValue(rawValue);
        const isHighlighted = highlightedIndex === index;
        const previousValue = previousValues?.[idx] ?? 0;
        const hasNewValue = !isClearing && rawValue !== 0 && rawValue !== previousValue;
        const baseState = createCellState(isHighlighted, isClearing, hasNewValue);
        const state: RegisterCellState = {
          ...baseState,
          isEmpty: rawValue === 0 && !baseState.isActive,
        };

        return (
          <RegisterCell
            key={`reg-${String(idx)}`}
            value={value}
            index={index}
            state={state}
          />
        );
      })}
    </g>
  );
}
