"use client";

import type { RefreshMode, FSMState, HiddenRefreshState } from "@/src/lib/types";
import { RefreshModeSelector } from "./refresh-control/refresh-mode-selector";
import { RefreshStatusDisplay } from "./refresh-control/refresh-status-display";
import { HiddenRefreshInfo } from "./refresh-control/hidden-refresh-info";
import { HiddenRefreshProgress } from "./refresh-control/hidden-refresh-progress";
import { ManualRefreshTrigger } from "./refresh-control/manual-refresh-trigger";

interface RefreshControlSectionProps {
  readonly refreshMode: RefreshMode;
  readonly fsmState: FSMState;
  readonly isRefreshing: boolean;
  readonly totalRowsToRefresh: number;
  readonly tick: number;
  readonly nextRefreshTick: number;
  readonly refreshCounter: number;
  readonly hiddenRefresh: HiddenRefreshState;
  readonly refreshRowCounter: number;
  readonly onRefreshModeChange: (mode: RefreshMode) => void;
  readonly onTotalRowsChange: (rows: number) => void;
  readonly onInitiateHiddenRefresh: () => void;
}

export function RefreshControlSection({
  refreshMode,
  fsmState,
  isRefreshing,
  totalRowsToRefresh,
  tick,
  nextRefreshTick,
  refreshCounter,
  hiddenRefresh,
  refreshRowCounter,
  onRefreshModeChange,
  onTotalRowsChange,
  onInitiateHiddenRefresh,
}: Readonly<RefreshControlSectionProps>) {
  const showHiddenInfo = refreshMode === "HIDDEN";
  const showManualTrigger = refreshMode === "HIDDEN" && !isRefreshing && fsmState === "IDLE";

  return (
    <>
      <RefreshModeSelector refreshMode={refreshMode} onRefreshModeChange={onRefreshModeChange} />
      <RefreshStatusDisplay isRefreshing={isRefreshing} fsmState={fsmState} />
      {showHiddenInfo && (
        <HiddenRefreshInfo
          totalRowsToRefresh={totalRowsToRefresh}
          tick={tick}
          nextRefreshTick={nextRefreshTick}
          refreshCounter={refreshCounter}
          onTotalRowsChange={onTotalRowsChange}
        />
      )}
      {hiddenRefresh.isActive && (
        <HiddenRefreshProgress
          hiddenRefresh={hiddenRefresh}
          totalRowsToRefresh={totalRowsToRefresh}
          refreshRowCounter={refreshRowCounter}
        />
      )}
      {showManualTrigger && <ManualRefreshTrigger onInitiateHiddenRefresh={onInitiateHiddenRefresh} />}
    </>
  );
}
