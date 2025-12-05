"use client";

import { cn } from "@/src/lib/utils";
import type { FSMState } from "@/src/lib/types";

interface RefreshStatusDisplayProps {
  readonly isRefreshing: boolean;
  readonly fsmState: FSMState;
}

export function RefreshStatusDisplay({ isRefreshing, fsmState }: Readonly<RefreshStatusDisplayProps>) {
  const getRefreshStatus = () => {
    if (!isRefreshing) return "IDLE";
    if (fsmState === "HIDDEN_REFRESH") return "HIDDEN";
    return "AUTO";
  };

  return (
    <div className="flex items-center justify-between text-[10px]">
      <span className="text-muted-foreground">Status:</span>
      <span
        className={cn(
          "font-mono px-1.5 py-0.5 rounded",
          isRefreshing ? "bg-purple-500/20 text-purple-400" : "bg-muted text-muted-foreground"
        )}
      >
        {getRefreshStatus()}
      </span>
    </div>
  );
}
