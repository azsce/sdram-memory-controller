"use client";

import type { RefreshState, RefreshConfig } from "@/src/lib/types";

interface RefreshDelayPanelProps {
  readonly refreshState: RefreshState;
  readonly refreshConfig: RefreshConfig;
}

/**
 * Calculates delay percentage relative to refresh interval.
 */
function calculateDelayPercentage(delayTicks: number, refreshInterval: number): number {
  if (refreshInterval <= 0) return 0;
  return (delayTicks / refreshInterval) * 100;
}

/**
 * Gets the refresh interval based on schedule method.
 */
function getRefreshInterval(config: RefreshConfig): number {
  return config.scheduleMethod === "DISTRIBUTED"
    ? config.distributedInterval
    : config.burstPeriod;
}

/**
 * Gets the color class for the last delay display based on significance.
 */
function getLastDelayColorClass(isSignificant: boolean, isNegligible: boolean): string {
  if (isSignificant) return "text-yellow-500";
  if (isNegligible) return "text-green-500";
  return "text-foreground";
}

/**
 * Displays refresh delay statistics in the debugger view.
 * Requirements: 23.7-23.9
 */
export function RefreshDelayPanel({ refreshState, refreshConfig }: Readonly<RefreshDelayPanelProps>) {
  const refreshInterval = getRefreshInterval(refreshConfig);
  const hasDelays = refreshState.delayedRefreshCount > 0;

  // Calculate average delay (Requirements 23.7)
  const averageDelay = hasDelays
    ? refreshState.totalDelayTicks / refreshState.delayedRefreshCount
    : 0;
  const averageDelayPercentage = calculateDelayPercentage(averageDelay, refreshInterval);

  // Calculate max delay percentage (Requirements 23.8)
  const maxDelayPercentage = calculateDelayPercentage(
    refreshState.maxDelayObserved,
    refreshInterval
  );

  // Determine if last delay was significant
  const lastDelayPercentage = calculateDelayPercentage(
    refreshState.lastDelayTicks,
    refreshInterval
  );
  const isLastDelaySignificant = lastDelayPercentage > 10;
  const isLastDelayNegligible = lastDelayPercentage < 1;

  return (
    <div className="bg-muted/50 rounded-lg p-3 space-y-2">
      <h4 className="text-sm font-medium text-foreground">Refresh Delay Statistics</h4>

      {!hasDelays ? (
        <p className="text-xs text-muted-foreground">No delays observed</p>
      ) : (
        <div className="space-y-1.5">
          {/* Delayed refresh count (Requirements 23.6) */}
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Delayed Refreshes:</span>
            <span className="font-mono text-foreground">
              {String(refreshState.delayedRefreshCount)}
            </span>
          </div>

          {/* Average delay (Requirements 23.7) */}
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Average Delay:</span>
            <span className="font-mono text-foreground">
              {averageDelay.toFixed(1)} ticks ({averageDelayPercentage.toFixed(2)}%)
            </span>
          </div>

          {/* Max delay observed (Requirements 23.8) */}
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Max Delay:</span>
            <span className="font-mono text-foreground">
              {String(refreshState.maxDelayObserved)} ticks ({maxDelayPercentage.toFixed(2)}%)
            </span>
          </div>

          {/* Last delay with status indicator */}
          {refreshState.lastDelayTicks > 0 && (
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Last Delay:</span>
              <span className={`font-mono ${getLastDelayColorClass(isLastDelaySignificant, isLastDelayNegligible)}`}>
                {String(refreshState.lastDelayTicks)} ticks ({lastDelayPercentage.toFixed(2)}%)
                {isLastDelaySignificant && " ⚠️"}
                {isLastDelayNegligible && " ✓"}
              </span>
            </div>
          )}

          {/* Refresh interval reference */}
          <div className="flex justify-between text-xs pt-1 border-t border-border/50">
            <span className="text-muted-foreground">Refresh Interval:</span>
            <span className="font-mono text-muted-foreground">
              {String(refreshInterval)} ticks
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
