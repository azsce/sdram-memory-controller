"use client";

interface RegisterDisplayProps {
  readonly label: string;
  readonly value: string;
  readonly yOffset: number;
  readonly isActive?: boolean;
  readonly activeColor?: string;
}

export function RegisterDisplay({
  label,
  value,
  yOffset,
  isActive = false,
  activeColor = "currentColor",
}: RegisterDisplayProps) {
  return (
    <g transform={`translate(10, ${String(yOffset)})`}>
      <rect
        x={0}
        y={0}
        width={160}
        height={40}
        rx={4}
        fill={isActive ? activeColor : "currentColor"}
        fillOpacity={isActive ? 0.2 : 0.1}
        stroke={isActive ? activeColor : "currentColor"}
        strokeOpacity={isActive ? 1 : 0.3}
        strokeWidth={isActive ? 1.5 : 1}
      />
      <text x={10} y={16} className="fill-muted-foreground text-[10px]">
        {label}
      </text>
      <text x={80} y={30} textAnchor="middle" className="fill-foreground text-xs font-mono">
        {value}
      </text>
    </g>
  );
}
