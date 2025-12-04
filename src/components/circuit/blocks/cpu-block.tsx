"use client";

import { cn } from "@/src/lib/utils";
import type { CPUState } from "@/src/lib/types";

interface CPUBlockProps {
  readonly x: number;
  readonly y: number;
  readonly isActive: boolean;
  readonly cpuState: CPUState;
  readonly currentAddress: number;
  readonly dataValue: number;
}

export function CPUBlock({ x, y, isActive, cpuState, currentAddress, dataValue }: CPUBlockProps) {
  const stateColors = {
    IDLE: "#22c55e",
    BUSY: "#eab308",
    STALLED: "#f97316",
    ERROR: "#ef4444",
  };

  return (
    <g transform={`translate(${String(x)}, ${String(y)})`}>
      {/* Main CPU Block */}
      <rect
        x={0}
        y={0}
        width={180}
        height={280}
        rx={8}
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

      {/* State Indicator */}
      <g transform="translate(10, 40)">
        <rect
          x={0}
          y={0}
          width={160}
          height={24}
          rx={4}
          fill={stateColors[cpuState]}
          fillOpacity={0.2}
          stroke={stateColors[cpuState]}
          strokeWidth={1}
        />
        <text x={80} y={16} textAnchor="middle" className="text-xs font-mono" fill={stateColors[cpuState]}>
          {cpuState}
        </text>
      </g>

      {/* PC (Program Counter) */}
      <g transform="translate(10, 75)">
        <rect
          x={0}
          y={0}
          width={160}
          height={40}
          rx={4}
          fill="currentColor"
          fillOpacity={0.1}
          stroke="currentColor"
          strokeOpacity={0.3}
        />
        <text x={10} y={16} className="fill-muted-foreground text-[10px]">
          PC
        </text>
        <text x={80} y={30} textAnchor="middle" className="fill-foreground text-xs font-mono">
          0x{(currentAddress & 0xffff).toString(16).padStart(4, "0").toUpperCase()}
        </text>
      </g>

      {/* MAR (Memory Address Register) */}
      <g transform="translate(10, 125)">
        <rect
          x={0}
          y={0}
          width={160}
          height={40}
          rx={4}
          fill={isActive ? "#3b82f6" : "currentColor"}
          fillOpacity={isActive ? 0.2 : 0.1}
          stroke={isActive ? "#3b82f6" : "currentColor"}
          strokeOpacity={isActive ? 1 : 0.3}
          strokeWidth={isActive ? 1.5 : 1}
        />
        <text x={10} y={16} className="fill-muted-foreground text-[10px]">
          MAR
        </text>
        <text x={80} y={30} textAnchor="middle" className="fill-foreground text-xs font-mono">
          0x{currentAddress.toString(16).padStart(8, "0").toUpperCase()}
        </text>
      </g>

      {/* MDR (Memory Data Register) */}
      <g transform="translate(10, 175)">
        <rect
          x={0}
          y={0}
          width={160}
          height={40}
          rx={4}
          fill={isActive ? "#22c55e" : "currentColor"}
          fillOpacity={isActive ? 0.2 : 0.1}
          stroke={isActive ? "#22c55e" : "currentColor"}
          strokeOpacity={isActive ? 1 : 0.3}
          strokeWidth={isActive ? 1.5 : 1}
        />
        <text x={10} y={16} className="fill-muted-foreground text-[10px]">
          MDR
        </text>
        <text x={80} y={30} textAnchor="middle" className="fill-foreground text-xs font-mono">
          0x{dataValue.toString(16).padStart(2, "0").toUpperCase()}
        </text>
      </g>

      {/* Control Unit */}
      <g transform="translate(10, 225)">
        <rect
          x={0}
          y={0}
          width={160}
          height={40}
          rx={4}
          fill="currentColor"
          fillOpacity={0.1}
          stroke="currentColor"
          strokeOpacity={0.3}
        />
        <text x={80} y={16} textAnchor="middle" className="fill-muted-foreground text-[10px]">
          Control Unit
        </text>
        <text x={80} y={30} textAnchor="middle" className="fill-foreground text-xs font-mono">
          R/W Logic
        </text>
      </g>

      {/* Output pins */}
      <circle cx={180} cy={80} r={4} fill="#3b82f6" />
      <circle cx={180} cy={120} r={4} fill="#ef4444" />
      <circle cx={180} cy={160} r={4} fill="#22c55e" />
    </g>
  );
}
