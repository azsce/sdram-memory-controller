"use client"

interface MultiplexerModuleProps {
  x: number
  y: number
  width: number
  height: number
  label: string
  inputs: string[]
  isActive: boolean
  showInternal?: boolean
}

export function MultiplexerModule({
  x,
  y,
  width,
  height,
  label,
  inputs,
  isActive,
  showInternal = false,
}: MultiplexerModuleProps) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {/* Trapezoid shape for MUX */}
      <path
        d={`M 10,0 L ${width - 10},0 L ${width},${height} L 0,${height} Z`}
        fill={isActive ? "#22c55e" : "currentColor"}
        fillOpacity={isActive ? 0.2 : 0.1}
        stroke={isActive ? "#22c55e" : "currentColor"}
        strokeWidth={isActive ? 1.5 : 1}
        strokeOpacity={isActive ? 1 : 0.5}
        className="transition-all duration-200"
      />

      <text x={width / 2} y={height / 2 - 4} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
        {label}
      </text>

      {/* Input labels */}
      <g transform={`translate(0, ${height / 2 + 6})`}>
        {inputs.map((input, i) => (
          <text
            key={i}
            x={15 + i * ((width - 30) / (inputs.length - 1 || 1))}
            y={8}
            textAnchor="middle"
            className="fill-muted-foreground text-[7px]"
          >
            {input}
          </text>
        ))}
      </g>

      {/* Select line indicator */}
      <line x1={width / 2} y1={-5} x2={width / 2} y2={0} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1} />
      <text x={width / 2 + 8} y={-2} className="fill-muted-foreground text-[6px]">
        SEL
      </text>
    </g>
  )
}
