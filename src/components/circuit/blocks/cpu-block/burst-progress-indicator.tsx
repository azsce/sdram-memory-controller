"use client";

import { cn } from "@/src/lib/utils";

interface BurstProgressIndicatorProps {
  /** Current burst progress (0-based index of completed reads) */
  readonly current: number;
  /** Total number of reads in the burst */
  readonly total: number;
  /** Y offset for positioning */
  readonly yOffset?: number;
}

/**
 * Displays burst read progress indicator "Burst: X/Y".
 * Requirements: 25.14 - Show "Burst: X/Y" during burst read
 */
export function BurstProgressIndicator({
  current,
  total,
  yOffset = 55,
}: BurstProgressIndicatorProps) {
  // Don't show if not in a burst operation (total <= 1)
  if (total <= 1) {
    return null;
  }

  const progressText = `Burst: ${String(current)}/${String(total)}`;
  const progressPercent = total > 0 ? (current / total) * 100 : 0;
  const isComplete = current >= total;

  return (
    <g transform={`translate(10, ${String(yOffset)})`}>
      {/* Background */}
      <rect
        x={0}
        y={0}
        width={160}
        height={16}
        rx={3}
        fill={isComplete ? "#22c55e" : "#3b82f6"}
        fillOpacity={0.15}
        stroke={isComplete ? "#22c55e" : "#3b82f6"}
        strokeOpacity={0.5}
        strokeWidth={1}
        className={cn(
          "transition-all duration-200",
          !isComplete && "animate-pulse"
        )}
      />

      {/* Progress bar fill */}
      <rect
        x={1}
        y={1}
        width={Math.max(0, (158 * progressPercent) / 100)}
        height={14}
        rx={2}
        fill={isComplete ? "#22c55e" : "#3b82f6"}
        fillOpacity={0.3}
        className="transition-all duration-150"
      />

      {/* Progress text */}
      <text
        x={80}
        y={12}
        textAnchor="middle"
        className={cn(
          "text-[10px] font-mono font-medium",
          isComplete ? "fill-green-500" : "fill-blue-500"
        )}
      >
        {progressText}
      </text>
    </g>
  );
}
