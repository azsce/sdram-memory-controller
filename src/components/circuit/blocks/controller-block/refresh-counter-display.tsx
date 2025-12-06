"use client";

import type { RefreshState, RefreshConfig } from "@/src/lib/types";

interface RefreshCounterDisplayProps {
  readonly refreshState: RefreshState;
  readonly refreshConfig: RefreshConfig;
  readonly currentTick: number;
}

function formatBankRow(bank: number, row: number): string {
  return `B${String(bank)}:R${String(row)}`;
}

function formatCountdown(ticksRemaining: number): string {
  if (ticksRemaining <= 0) return "NOW";
  return `${String(ticksRemaining)} ticks`;
}

export function RefreshCounterDisplay({ refreshState, refreshConfig, currentTick }: RefreshCounterDisplayProps) {
  const { currentRefreshBank, currentRefreshRow, nextRefreshTick, burstRowsCompleted, burstTotalRows } = refreshState;

  const ticksUntilRefresh = Math.max(0, nextRefreshTick - currentTick);
  const isBurstMode = refreshConfig.scheduleMethod === "BURST";
  const isHiddenMode = refreshConfig.triggerMethod === "HIDDEN";

  return (
    <g>
      {/* Section Header */}
      <text x="0" y="0" fontSize="9" fontWeight="600" fill="#374151" className="select-none">
        Refresh Counter
      </text>

      {/* Counter Background */}
      <rect x="0" y="6" width="130" height="50" rx="3" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="0.5" />

      {/* Current Bank/Row */}
      <text x="6" y="18" fontSize="7" fill="#6b7280" className="select-none">
        Current:
      </text>
      <text x="40" y="18" fontSize="8" fontWeight="600" fill="#1f2937" fontFamily="monospace" className="select-none">
        {formatBankRow(currentRefreshBank, currentRefreshRow)}
      </text>

      {/* Bank/Row Visual Indicator */}
      <g transform="translate(85, 10)">
        {/* Bank indicators */}
        {[0, 1, 2, 3].map((bank) => (
          <rect
            key={`bank-${String(bank)}`}
            x={bank * 10}
            y="0"
            width="8"
            height="6"
            rx="1"
            fill={bank === currentRefreshBank ? "#3b82f6" : "#e5e7eb"}
          />
        ))}
      </g>

      {/* Next Refresh Countdown */}
      <text x="6" y="32" fontSize="7" fill="#6b7280" className="select-none">
        Next in:
      </text>
      <text x="40" y="32" fontSize="8" fontWeight="500" fill={ticksUntilRefresh <= 10 ? "#dc2626" : "#374151"} className="select-none">
        {formatCountdown(ticksUntilRefresh)}
      </text>

      {/* Progress indicator for countdown */}
      {!isBurstMode && (
        <g transform="translate(6, 38)">
          <rect x="0" y="0" width="118" height="4" rx="2" fill="#e5e7eb" />
          <rect
            x="0"
            y="0"
            width={Math.max(0, 118 * (1 - ticksUntilRefresh / refreshConfig.distributedInterval))}
            height="4"
            rx="2"
            fill="#3b82f6"
          />
        </g>
      )}

      {/* Burst Progress (shown during burst refresh) */}
      {isBurstMode && refreshState.isRefreshing && (
        <g transform="translate(6, 38)">
          <rect x="0" y="0" width="118" height="4" rx="2" fill="#e5e7eb" />
          <rect
            x="0"
            y="0"
            width={118 * (burstRowsCompleted / burstTotalRows)}
            height="4"
            rx="2"
            fill="#22c55e"
          />
          <text x="60" y="12" fontSize="6" fill="#6b7280" textAnchor="middle" className="select-none">
            {burstRowsCompleted}/{burstTotalRows}
          </text>
        </g>
      )}

      {/* Hidden Refresh Per-Bank Counters */}
      {isHiddenMode && (
        <g transform="translate(0, 58)">
          <text x="6" y="0" fontSize="6" fill="#6b7280" className="select-none">
            Per-bank:
          </text>
          <text x="40" y="0" fontSize="6" fontFamily="monospace" fill="#374151" className="select-none">
            {refreshState.hiddenRefreshCounters.map((row, bank) => `B${String(bank)}:R${String(row)}`).join(" ")}
          </text>
        </g>
      )}
    </g>
  );
}
