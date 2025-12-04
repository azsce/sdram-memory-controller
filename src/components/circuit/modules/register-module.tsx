"use client";

interface RegisterModuleProps {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly label: string;
  readonly bits: number;
  readonly value?: number;
  readonly isActive: boolean;
  readonly showInternal?: boolean;
}

export function RegisterModule({
  x,
  y,
  width,
  height,
  label,
  bits,
  isActive,
  showInternal = false,
}: RegisterModuleProps) {
  return (
    <g transform={`translate(${String(x)}, ${String(y)})`}>
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        rx={4}
        fill={isActive ? "#3b82f6" : "currentColor"}
        fillOpacity={isActive ? 0.2 : 0.1}
        stroke={isActive ? "#3b82f6" : "currentColor"}
        strokeWidth={isActive ? 1.5 : 1}
        strokeOpacity={isActive ? 1 : 0.5}
        className="transition-all duration-200"
      />

      <text x={width / 2} y={12} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
        {label}
      </text>

      {showInternal ? (
        // Show D-Flip-Flop array representation
        <g transform={`translate(4, 18)`}>
          {Array.from({ length: Math.min(bits, 8) }).map((_, i) => (
            <rect
              key={i}
              x={i * ((width - 8) / Math.min(bits, 8))}
              y={0}
              width={(width - 8) / Math.min(bits, 8) - 2}
              height={12}
              rx={1}
              fill="currentColor"
              fillOpacity={0.2}
              stroke="currentColor"
              strokeOpacity={0.3}
              strokeWidth={0.5}
            />
          ))}
        </g>
      ) : (
        <text x={width / 2} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-[8px]">
          {bits}-bit Register
        </text>
      )}
    </g>
  );
}
