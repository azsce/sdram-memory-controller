"use client";

interface CounterModuleProps {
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

export function CounterModule({
  x,
  y,
  width,
  height,
  label,
  bits,
  isActive,
  showInternal = false,
}: CounterModuleProps) {
  return (
    <g transform={`translate(${String(x)}, ${String(y)})`}>
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        rx={4}
        fill={isActive ? "#eab308" : "currentColor"}
        fillOpacity={isActive ? 0.2 : 0.1}
        stroke={isActive ? "#eab308" : "currentColor"}
        strokeWidth={isActive ? 1.5 : 1}
        strokeOpacity={isActive ? 1 : 0.5}
        className="transition-all duration-200"
      />

      <text x={width / 2} y={12} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
        {label}
      </text>

      {showInternal ? (
        // Show T-Flip-Flop chain representation
        <g transform={`translate(4, 18)`}>
          {Array.from({ length: Math.min(bits, 6) }).map((_, i) => (
            <g key={i}>
              <rect
                x={i * ((width - 8) / Math.min(bits, 6))}
                y={0}
                width={(width - 8) / Math.min(bits, 6) - 2}
                height={12}
                rx={1}
                fill="currentColor"
                fillOpacity={0.2}
                stroke="currentColor"
                strokeOpacity={0.3}
                strokeWidth={0.5}
              />
              {i > 0 && (
                <line
                  x1={i * ((width - 8) / Math.min(bits, 6)) - 2}
                  y1={6}
                  x2={i * ((width - 8) / Math.min(bits, 6))}
                  y2={6}
                  stroke="currentColor"
                  strokeOpacity={0.5}
                  strokeWidth={0.5}
                />
              )}
            </g>
          ))}
        </g>
      ) : (
        <g>
          <text x={width / 2} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-[8px]">
            {bits}-bit Counter
          </text>
          {/* Inc/Load pins */}
          <text x={10} y={height / 2 + 3} className="fill-muted-foreground text-[6px]">
            INC
          </text>
          <text x={width - 18} y={height / 2 + 3} className="fill-muted-foreground text-[6px]">
            LD
          </text>
        </g>
      )}
    </g>
  );
}
