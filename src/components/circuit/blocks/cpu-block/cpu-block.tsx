"use client";

import { cn } from "@/src/lib/utils";
import type { CPUState, CPURegisters } from "@/src/lib/types";
import { CPU_DIMENSIONS } from "./constants";
import { formatAddress, formatProgramCounter, formatDataValue } from "./utils";
import { StateIndicator } from "./state-indicator";
import { RegisterDisplay } from "./register-display";
import { ControlUnit } from "./control-unit";
import { OutputPins } from "./output-pins";
import { CPURegistersDisplay } from "./cpu-registers";
import { BurstProgressIndicator } from "./burst-progress-indicator";
import type { RegisterIndex } from "./types";

interface BurstProgress {
  readonly current: number;
  readonly total: number;
}

interface CPUBlockProps {
  readonly x: number;
  readonly y: number;
  readonly isActive: boolean;
  readonly cpuState: CPUState;
  readonly currentAddress: number;
  readonly dataValue: number;
  readonly cpuRegisters?: CPURegisters;
  readonly highlightedRegisterIndex?: RegisterIndex | null;
  readonly isRegisterClearing?: boolean;
  readonly previousRegisterValues?: CPURegisters | null;
  /** Burst read progress for indicator (Requirements 25.14) */
  readonly burstProgress?: BurstProgress;
}

export function CPUBlock({
  x,
  y,
  isActive,
  cpuState,
  currentAddress,
  dataValue,
  cpuRegisters = [0, 0, 0, 0, 0, 0, 0, 0],
  highlightedRegisterIndex = null,
  isRegisterClearing = false,
  previousRegisterValues = null,
  burstProgress,
}: CPUBlockProps) {
  return (
    <g transform={`translate(${String(x)}, ${String(y)})`}>
      {/* Main CPU Block */}
      <rect
        x={0}
        y={0}
        width={CPU_DIMENSIONS.WIDTH}
        height={CPU_DIMENSIONS.HEIGHT}
        rx={CPU_DIMENSIONS.BORDER_RADIUS}
        fill="url(#cpuGradient)"
        stroke={isActive ? "#3b82f6" : "currentColor"}
        strokeWidth={isActive ? 2 : 1}
        className={cn("transition-all duration-300", isActive && "filter drop-shadow-lg")}
        filter={isActive ? "url(#glow)" : undefined}
      />

      {/* Title */}
      <text x={90} y={25} textAnchor="middle" className="fill-foreground text-sm font-bold">
        CPU
      </text>

      <StateIndicator cpuState={cpuState} />

      {/* Burst Progress Indicator (Requirements 25.14) */}
      {burstProgress && (
        <BurstProgressIndicator
          current={burstProgress.current}
          total={burstProgress.total}
        />
      )}

      {/* CPU Registers (R0-R7) for burst read operations */}
      <CPURegistersDisplay
        registers={cpuRegisters}
        highlightedIndex={highlightedRegisterIndex}
        isClearing={isRegisterClearing}
        previousValues={previousRegisterValues}
      />

      <RegisterDisplay label="PC" value={formatProgramCounter(currentAddress)} yOffset={135} />

      <RegisterDisplay
        label="MAR"
        value={formatAddress(currentAddress)}
        yOffset={185}
        isActive={isActive}
        activeColor="#3b82f6"
      />

      <RegisterDisplay
        label="MDR"
        value={formatDataValue(dataValue)}
        yOffset={235}
        isActive={isActive}
        activeColor="#22c55e"
      />

      <ControlUnit yOffset={285} />

      <OutputPins />
    </g>
  );
}
