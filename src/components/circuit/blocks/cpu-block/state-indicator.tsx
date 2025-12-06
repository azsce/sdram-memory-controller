"use client";

import { cn } from "@/src/lib/utils";
import type { CPUState } from "@/src/lib/types";
import { STATE_COLORS } from "./constants";

interface StateIndicatorProps {
  readonly cpuState: CPUState;
}

/**
 * CPU State Indicator Component.
 * Shows the current CPU state with appropriate styling.
 * When STALLED, shows a prominent indicator without displaying the reason
 * (CPU doesn't know why it's stalled - could be refresh, bank conflict, etc.)
 * Requirements: 1.6, 8.4, 8.13
 */
export function StateIndicator({ cpuState }: StateIndicatorProps) {
  const color = STATE_COLORS[cpuState];
  const isStalled = cpuState === "STALLED";

  return (
    <g transform="translate(10, 40)">
      {/* Background rectangle with animation for STALLED state */}
      <rect
        x={0}
        y={0}
        width={160}
        height={24}
        rx={4}
        fill={color}
        fillOpacity={isStalled ? 0.3 : 0.2}
        stroke={color}
        strokeWidth={isStalled ? 2 : 1}
        className={cn("transition-all duration-200", isStalled && "animate-pulse")}
      />
      {/* State text - no reason displayed for STALLED (CPU doesn't know why) */}
      <text
        x={80}
        y={16}
        textAnchor="middle"
        className={cn("text-xs font-mono", isStalled && "font-bold")}
        fill={color}
      >
        {cpuState}
      </text>
    </g>
  );
}
