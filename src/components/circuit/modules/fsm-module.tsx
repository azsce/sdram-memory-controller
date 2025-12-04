"use client";

import type { FSMState } from "@/src/lib/types";

interface FSMModuleProps {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly currentState: FSMState;
  readonly isActive: boolean;
}

const STATE_COLORS: Record<FSMState, string> = {
  IDLE: "#6b7280",
  PRECHARGE: "#eab308",
  ACTIVE: "#22c55e",
  READ: "#3b82f6",
  WRITE: "#f97316",
  BURST_READ: "#06b6d4",
  BURST_WRITE: "#f59e0b",
  REFRESH: "#ef4444",
  HIDDEN_REFRESH: "#53de63ff",
};

export function FSMModule({ x, y, width, height, currentState, isActive }: FSMModuleProps) {
  const states: FSMState[] = ["IDLE", "ACTIVE", "READ", "WRITE", "REFRESH"];
  const statePositions = [
    { x: width / 2, y: 15 }, // IDLE
    { x: width / 2, y: 30 }, // ACTIVE
    { x: 25, y: 45 }, // READ
    { x: width - 25, y: 45 }, // WRITE
    { x: width / 2, y: 45 }, // REFRESH
  ];

  return (
    <g transform={`translate(${String(x)}, ${String(y)})`}>
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        rx={4}
        fill={isActive ? STATE_COLORS[currentState] : "currentColor"}
        fillOpacity={isActive ? 0.15 : 0.1}
        stroke={isActive ? STATE_COLORS[currentState] : "currentColor"}
        strokeWidth={isActive ? 1.5 : 1}
        strokeOpacity={isActive ? 1 : 0.5}
        className="transition-all duration-200"
      />

      <text x={width / 2} y={-3} textAnchor="middle" className="fill-muted-foreground text-[8px]">
        FSM Controller
      </text>

      {/* State bubbles */}
      {states.map((state, i) => {
        const pos = statePositions[i];
        const isCurrent = currentState === state;

        return (
          <g key={state}>
            <circle
              cx={pos.x}
              cy={pos.y}
              r={8}
              fill={isCurrent ? STATE_COLORS[state] : "transparent"}
              stroke={STATE_COLORS[state]}
              strokeWidth={isCurrent ? 2 : 1}
              className="transition-all duration-200"
            />
            <text x={pos.x} y={pos.y + 3} textAnchor="middle" className="fill-foreground text-[5px] font-medium">
              {state.slice(0, 3)}
            </text>
          </g>
        );
      })}

      {/* Transition arrows (simplified) */}
      <path
        d="M 65 23 L 65 28"
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.3}
        strokeWidth={0.5}
        markerEnd="url(#arrowhead)"
      />
    </g>
  );
}
