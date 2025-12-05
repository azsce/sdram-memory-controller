"use client";

import { RefreshCw } from "lucide-react";
import type { HiddenRefreshState } from "@/src/lib/types";

interface RefreshProgressProps {
  readonly hiddenRefresh: HiddenRefreshState;
  readonly totalRowsToRefresh: number;
}

export function RefreshProgress({ hiddenRefresh, totalRowsToRefresh }: Readonly<RefreshProgressProps>) {
  const progressPercent = (hiddenRefresh.rowsRefreshed / totalRowsToRefresh) * 100;

  return (
    <>
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-purple-400 font-medium flex items-center gap-1">
          <RefreshCw className="w-3 h-3 animate-spin" />
          Hidden Refresh (CAS-before-RAS)
        </span>
        <span className="font-mono text-purple-300">
          {String(hiddenRefresh.rowsRefreshed)}/{String(totalRowsToRefresh)} rows
        </span>
      </div>
      <div className="flex items-center gap-1">
        <div className="flex-1 h-1 bg-purple-900/50 rounded-full overflow-hidden">
          <div
            className="h-full bg-purple-500 transition-all duration-150"
            style={{ width: `${String(progressPercent)}%` }}
          />
        </div>
      </div>
      {hiddenRefresh.priorReadDataValid && (
        <div className="text-[9px] text-green-400">
          Prior read data valid: 0x{(hiddenRefresh.priorReadData ?? 0).toString(16).padStart(2, "0").toUpperCase()}
        </div>
      )}
    </>
  );
}
