"use client";

import { Activity } from "lucide-react";
import { cn } from "@/src/lib/utils";
import type { FSMState } from "@/src/lib/types";
import { getFsmStateClassName } from "./utils";

interface DebuggerHeaderProps {
  readonly operationType: string;
  readonly tick: number;
  readonly fsmState: FSMState;
}

export function DebuggerHeader({ operationType, tick, fsmState }: Readonly<DebuggerHeaderProps>) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Activity className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-semibold text-foreground">Lifecycle Debugger</span>
        <span className="text-[10px] text-muted-foreground">({operationType})</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded">T:{tick}</span>
        <span className={cn("text-[10px] font-mono px-1.5 py-0.5 rounded", getFsmStateClassName(fsmState))}>
          {fsmState}
        </span>
      </div>
    </div>
  );
}
