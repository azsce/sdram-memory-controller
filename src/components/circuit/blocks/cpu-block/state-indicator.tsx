"use client";

import type { CPUState } from "@/src/lib/types";
import { STATE_COLORS } from "./constants";

interface StateIndicatorProps {
  readonly cpuState: CPUState;
}

export function StateIndicator({ cpuState }: StateIndicatorProps) {
  const color = STATE_COLORS[cpuState];

  return (
    <g transform="translate(10, 40)">
      <rect x={0} y={0} width={160} height={24} rx={4} fill={color} fillOpacity={0.2} stroke={color} strokeWidth={1} />
      <text x={80} y={16} textAnchor="middle" className="text-xs font-mono" fill={color}>
        {cpuState}
      </text>
    </g>
  );
}
