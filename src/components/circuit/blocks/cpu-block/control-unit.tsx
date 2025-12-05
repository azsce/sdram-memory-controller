"use client";

export function ControlUnit() {
  return (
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
  );
}
