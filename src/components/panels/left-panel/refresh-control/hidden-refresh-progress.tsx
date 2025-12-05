"use client";

import { RefreshCw } from "lucide-react";
import type { HiddenRefreshState } from "@/src/lib/types";
import { formatHex } from "../utils";

interface HiddenRefreshProgressProps {
  readonly hiddenRefresh: HiddenRefreshState;
  readonly totalRowsToRefresh: number;
  readonly refreshRowCounter: number;
}

export function HiddenRefreshProgress({
  hiddenRefresh,
  totalRowsToRefresh,
  refreshRowCounter,
}: Readonly<HiddenRefreshProgressProps>) {
  const progressPercent = ((totalRowsToRefresh - hiddenRefresh.cyclesRemaining) / totalRowsToRefresh) * 100;

  return (
    <div className="p-1.5 bg-purple-500/10 border border-purple-500/30 rounded space-y-1">
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-purple-400 font-medium flex items-center gap-1">
          <RefreshCw className="w-3 h-3 animate-spin" />
          Hidden Refresh Active
        </span>
      </div>
      <div className="flex items-center gap-1">
        <div className="flex-1 h-1.5 bg-purple-900/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-purple-500 transition-all duration-150"
            style={{ width: `${String(progressPercent)}%` }}
          />
        </div>
        <span className="text-[9px] font-mono text-purple-300">
          {hiddenRefresh.rowsRefreshed.toString()}/{totalRowsToRefresh.toString()}
        </span>
      </div>
      <div className="flex items-center justify-between text-[9px]">
        <span className="text-muted-foreground">Row Counter:</span>
        <span className="font-mono text-purple-300">{refreshRowCounter.toString()}</span>
      </div>
      {hiddenRefresh.priorReadDataValid && (
        <div className="flex items-center justify-between text-[9px]">
          <span className="text-muted-foreground">Prior Data Valid:</span>
          <span className="font-mono text-green-400">0x{formatHex(hiddenRefresh.priorReadData ?? 0, 2)}</span>
        </div>
      )}
    </div>
  );
}
