"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { cn } from "@/src/lib/utils";
import { getFsmStateClasses } from "./utils";

export function StatusDisplay() {
  const { tick, fsmState } = useSimulationStore();

  return (
    <div className="flex items-center gap-3 px-3 py-1.5 bg-muted/50 rounded-md">
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Tick:</span>
        <span className="text-sm font-mono font-medium">{tick}</span>
      </div>
      <div className="h-4 w-px bg-border" />
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-muted-foreground">FSM:</span>
        <span className={cn("text-xs font-mono px-1.5 py-0.5 rounded", getFsmStateClasses(fsmState))}>{fsmState}</span>
      </div>
    </div>
  );
}
