"use client";

import { useEffect } from "react";
import { cn } from "@/src/lib/utils";

interface AnimatedWireProps {
  readonly id: string;
  readonly path: string;
  readonly active: boolean;
  readonly signalType: "address" | "control" | "data" | "clock";
  readonly label?: string;
  readonly labelPosition?: { x: number; y: number };
  readonly bidirectional?: boolean;
}

const SIGNAL_COLORS = {
  address: "#3b82f6",
  control: "#ef4444",
  data: "#22c55e",
  clock: "#eab308",
};

function getMarkerEnd(bidirectional: boolean, active: boolean): string | undefined {
  if (bidirectional) {
    return undefined;
  }
  return active ? "url(#arrowhead-active)" : "url(#arrowhead)";
}

export function AnimatedWire({
  id,
  path,
  active,
  signalType,
  label,
  labelPosition,
  bidirectional = false,
}: AnimatedWireProps) {
  useEffect(() => {
    if (!active) {
      return;
    }

    const interval = setInterval(() => {}, 50);

    return () => {
      clearInterval(interval);
    };
  }, [active]);

  const color = SIGNAL_COLORS[signalType];

  return (
    <g>
      {/* Base wire */}
      <path
        d={path}
        fill="none"
        stroke={active ? color : "currentColor"}
        strokeWidth={active ? 3 : 2}
        strokeOpacity={active ? 1 : 0.3}
        className="transition-all duration-200"
        markerEnd={getMarkerEnd(bidirectional, active)}
      />

      {/* Animated dots when active */}
      {active && (
        <g>
          {[0, 1, 2].map(i => {
            const delay = (i * 0.33).toString();
            return (
              <circle key={i} r={3} fill={color} className="animate-pulse">
                <animateMotion dur="1s" repeatCount="indefinite" begin={`${delay}s`}>
                  <mpath href={`#${id}-path`} />
                </animateMotion>
              </circle>
            );
          })}
        </g>
      )}

      {/* Hidden path for animation */}
      <path id={`${id}-path`} d={path} fill="none" stroke="none" />

      {/* Label */}
      {label && labelPosition && (
        <text
          x={labelPosition.x.toString()}
          y={labelPosition.y.toString()}
          textAnchor="middle"
          className={cn("text-[8px] font-mono", active ? "fill-foreground" : "fill-muted-foreground")}
        >
          {label}
        </text>
      )}
    </g>
  );
}
