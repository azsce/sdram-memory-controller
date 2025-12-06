"use client";

import { memo, useMemo } from "react";

interface RefreshingBadgeProps {
  readonly isVisible: boolean;
  /** Current bank being refreshed (0-3) */
  readonly currentBank?: number;
  /** Current row being refreshed (0-15) */
  readonly currentRow?: number;
  /** Whether burst refresh is in progress */
  readonly isBurstRefresh?: boolean;
  /** Rows completed in burst refresh */
  readonly burstRowsCompleted?: number;
  /** Total rows in burst refresh (64) */
  readonly burstTotalRows?: number;
}

const BADGE_WIDTH = 140;
const BADGE_HEIGHT = 20;
const BADGE_X_POSITION = 250;

const RefreshingBadgeComponent = ({
  isVisible,
  currentBank = 0,
  currentRow = 0,
  isBurstRefresh = false,
  burstRowsCompleted = 0,
  burstTotalRows = 64,
}: RefreshingBadgeProps) => {
  const badgeText = useMemo(() => {
    if (isBurstRefresh) {
      return `Burst: Bank ${String(currentBank)}, Row ${String(currentRow)} (${String(burstRowsCompleted)}/${String(burstTotalRows)})`;
    }
    return `Refreshing Bank ${String(currentBank)}, Row ${String(currentRow)}`;
  }, [currentBank, currentRow, isBurstRefresh, burstRowsCompleted, burstTotalRows]);

  const badge = useMemo(
    () => (
      <rect
        x={0}
        y={0}
        width={BADGE_WIDTH}
        height={BADGE_HEIGHT}
        rx={4}
        fill="#8b5cf6"
        fillOpacity={0.3}
        stroke="#8b5cf6"
      />
    ),
    []
  );

  const text = useMemo(
    () => (
      <text x={BADGE_WIDTH / 2} y={14} textAnchor="middle" className="fill-purple-400 text-[9px] font-medium">
        {badgeText}
      </text>
    ),
    [badgeText]
  );

  if (!isVisible) return null;

  return (
    <g transform={`translate(${String(BADGE_X_POSITION)}, 10)`}>
      {badge}
      {text}
    </g>
  );
};

export const RefreshingBadge = memo(RefreshingBadgeComponent);
