"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

interface AnimatedWireProps {
  id: string
  path: string
  active: boolean
  signalType: "address" | "control" | "data" | "clock"
  label?: string
  labelPosition?: { x: number; y: number }
  bidirectional?: boolean
}

const SIGNAL_COLORS = {
  address: "#3b82f6",
  control: "#ef4444",
  data: "#22c55e",
  clock: "#eab308",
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
  const [animationOffset, setAnimationOffset] = useState(0)

  useEffect(() => {
    if (!active) return

    const interval = setInterval(() => {
      setAnimationOffset((prev) => (prev + 2) % 20)
    }, 50)

    return () => clearInterval(interval)
  }, [active])

  const color = SIGNAL_COLORS[signalType]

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
        markerEnd={!bidirectional ? (active ? "url(#arrowhead-active)" : "url(#arrowhead)") : undefined}
      />

      {/* Animated dots when active */}
      {active && (
        <g>
          {[0, 1, 2].map((i) => (
            <circle key={i} r={3} fill={color} className="animate-pulse">
              <animateMotion dur="1s" repeatCount="indefinite" begin={`${i * 0.33}s`}>
                <mpath href={`#${id}-path`} />
              </animateMotion>
            </circle>
          ))}
        </g>
      )}

      {/* Hidden path for animation */}
      <path id={`${id}-path`} d={path} fill="none" stroke="none" />

      {/* Label */}
      {label && labelPosition && (
        <text
          x={labelPosition.x}
          y={labelPosition.y}
          textAnchor="middle"
          className={cn("text-[8px] font-mono", active ? "fill-foreground" : "fill-muted-foreground")}
        >
          {label}
        </text>
      )}
    </g>
  )
}
