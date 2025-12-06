"use client";

import { cn } from "@/src/lib/utils";
import type { DataBusDirection, DataPacket } from "@/src/lib/types";

interface DataBusWireProps {
  readonly id: string;
  readonly path: string;
  readonly active: boolean;
  readonly direction: DataBusDirection;
  readonly packets?: DataPacket[];
  readonly label?: string;
  readonly labelPosition?: { readonly x: number; readonly y: number };
}

interface AnimatedDotsProps {
  readonly id: string;
  readonly direction: DataBusDirection;
  readonly packets?: DataPacket[];
}

interface DirectionArrowProps {
  readonly id: string;
  readonly direction: DataBusDirection;
}

const DATA_COLOR = "#22c55e";
const INACTIVE_COLOR = "currentColor";
const ACTIVE_DURATION = "0.8s";

/**
 * Determines if animation should be reversed based on direction.
 * Memory to CPU flows left-to-right on the first bus segment.
 * Requirements: 25.3
 */
function shouldReverseAnimation(direction: DataBusDirection): boolean {
  return direction === "CPU_TO_MEMORY";
}

/**
 * Renders animated dots flowing along the wire path.
 * Requirements: 25.13, 25.19-25.21
 */
function AnimatedDots({ id, direction, packets }: AnimatedDotsProps) {
  if (direction === "IDLE") {
    return null;
  }

  const isReversed = shouldReverseAnimation(direction);
  const dotCount = packets && packets.length > 0 ? Math.min(packets.length, 3) : 3;

  return (
    <g>
      {Array.from({ length: dotCount }, (_, i) => {
        const delay = (i * 0.25).toString();
        
        return (
          <g key={`dot-${String(i)}`}>
            <circle r={4} fill={DATA_COLOR} className="animate-pulse" opacity={0.9}>
              <animateMotion
                dur={ACTIVE_DURATION}
                repeatCount="indefinite"
                begin={`${delay}s`}
                keyPoints={isReversed ? "1;0" : "0;1"}
                keyTimes="0;1"
              >
                <mpath href={`#${id}-path`} />
              </animateMotion>
            </circle>
            {/* Glow effect for active packets */}
            <circle r={6} fill={DATA_COLOR} opacity={0.3} className="animate-pulse">
              <animateMotion
                dur={ACTIVE_DURATION}
                repeatCount="indefinite"
                begin={`${delay}s`}
                keyPoints={isReversed ? "1;0" : "0;1"}
                keyTimes="0;1"
              >
                <mpath href={`#${id}-path`} />
              </animateMotion>
            </circle>
          </g>
        );
      })}
    </g>
  );
}

/**
 * Direction arrow indicator showing data flow direction.
 * Requirements: 25.3
 */
function DirectionArrow({ id, direction }: DirectionArrowProps) {
  const isReversed = shouldReverseAnimation(direction);
  
  return (
    <g>
      <polygon
        points="0,-5 10,0 0,5"
        fill={DATA_COLOR}
        opacity={0.8}
      >
        <animateMotion
          dur="1.5s"
          repeatCount="indefinite"
          keyPoints={isReversed ? "0.8;0.2" : "0.2;0.8"}
          keyTimes="0;1"
        >
          <mpath href={`#${id}-path`} />
        </animateMotion>
        <animateTransform
          attributeName="transform"
          type="rotate"
          values={isReversed ? "180;180" : "0;0"}
          dur="1.5s"
          repeatCount="indefinite"
        />
      </polygon>
    </g>
  );
}

/**
 * Gets stroke properties based on active state.
 */
function getStrokeProps(active: boolean): { color: string; width: number; opacity: number } {
  if (active) {
    return { color: DATA_COLOR, width: 3, opacity: 1 };
  }
  return { color: INACTIVE_COLOR, width: 2, opacity: 0.3 };
}

/**
 * Data Bus Wire component with directional flow animation.
 * Shows animated data transfer from Memory to CPU or CPU to Memory.
 * Requirements: 25.2-25.3, 25.13, 25.19-25.21
 */
export function DataBusWire({
  id,
  path,
  active,
  direction,
  packets = [],
  label,
  labelPosition,
}: DataBusWireProps) {
  const stroke = getStrokeProps(active);
  const isAnimating = active && direction !== "IDLE";

  return (
    <g>
      {/* Base wire */}
      <path
        d={path}
        fill="none"
        stroke={stroke.color}
        strokeWidth={stroke.width}
        strokeOpacity={stroke.opacity}
        className={cn(
          "transition-all duration-200",
          isAnimating && "filter drop-shadow-sm"
        )}
      />

      {/* Pulsing glow effect when active */}
      {isAnimating && (
        <path
          d={path}
          fill="none"
          stroke={DATA_COLOR}
          strokeWidth={6}
          strokeOpacity={0.2}
          className="animate-pulse"
        />
      )}

      {/* Animated dots - only render when active */}
      {active && <AnimatedDots id={id} direction={direction} packets={packets} />}

      {/* Hidden path for animation reference */}
      <path id={`${id}-path`} d={path} fill="none" stroke="none" />

      {/* Label */}
      {label && labelPosition && (
        <text
          x={labelPosition.x.toString()}
          y={labelPosition.y.toString()}
          textAnchor="middle"
          className={cn(
            "text-[8px] font-mono",
            active ? "fill-foreground" : "fill-muted-foreground"
          )}
        >
          {label}
        </text>
      )}

      {/* Direction indicator arrow */}
      {isAnimating && <DirectionArrow id={id} direction={direction} />}
    </g>
  );
}
