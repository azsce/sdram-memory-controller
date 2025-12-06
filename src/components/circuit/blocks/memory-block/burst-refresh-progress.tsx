"use client";

import { memo, useMemo } from "react";

interface BurstRefreshProgressProps {
  /** Whether burst refresh is visible */
  readonly isVisible: boolean;
  /** Rows completed in burst refresh */
  readonly rowsCompleted: number;
  /** Total rows in burst refresh (64) */
  readonly totalRows: number;
}

const PROGRESS_WIDTH = 120;
const PROGRESS_HEIGHT = 8;
const PROGRESS_X = 140;
const PROGRESS_Y = 485;

const BurstRefreshProgressComponent = ({
  isVisible,
  rowsCompleted,
  totalRows,
}: BurstRefreshProgressProps) => {
  const progressPercentage = useMemo(
    () => (totalRows > 0 ? (rowsCompleted / totalRows) * 100 : 0),
    [rowsCompleted, totalRows]
  );

  const progressWidth = useMemo(
    () => (PROGRESS_WIDTH * progressPercentage) / 100,
    [progressPercentage]
  );

  const progressText = useMemo(
    () => `${String(rowsCompleted)}/${String(totalRows)}`,
    [rowsCompleted, totalRows]
  );

  if (!isVisible) return null;

  return (
    <g transform={`translate(${String(PROGRESS_X)}, ${String(PROGRESS_Y)})`}>
      {/* Progress bar background */}
      <rect
        x={0}
        y={0}
        width={PROGRESS_WIDTH}
        height={PROGRESS_HEIGHT}
        rx={4}
        fill="currentColor"
        fillOpacity={0.1}
        stroke="#8b5cf6"
        strokeOpacity={0.5}
      />
      {/* Progress bar fill */}
      <rect
        x={0}
        y={0}
        width={progressWidth}
        height={PROGRESS_HEIGHT}
        rx={4}
        fill="#8b5cf6"
        fillOpacity={0.6}
        className="transition-all duration-150"
      />
      {/* Progress text */}
      <text
        x={PROGRESS_WIDTH / 2}
        y={-3}
        textAnchor="middle"
        className="fill-purple-400 text-[8px] font-medium"
      >
        Burst Refresh: {progressText}
      </text>
    </g>
  );
};

export const BurstRefreshProgress = memo(BurstRefreshProgressComponent);
