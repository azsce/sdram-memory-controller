"use client";

import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import { ChevronRight } from "lucide-react";
import type { FSMState } from "@/src/lib/types";

type TransitionMode = "auto" | "manual" | "step-by-step";

interface FSMControlSectionProps {
  readonly transitionMode: TransitionMode;
  readonly fsmState: FSMState;
  readonly onTransitionModeChange: (mode: TransitionMode) => void;
  readonly onForceState: (state: FSMState) => void;
}

export function FSMControlSection({
  transitionMode,
  fsmState,
  onTransitionModeChange,
  onForceState,
}: Readonly<FSMControlSectionProps>) {
  return (
    <>
      <div className="flex gap-0.5">
        {(["auto", "manual", "step"] as const).map(mode => {
          const actualMode = mode === "step" ? "step-by-step" : mode;
          return (
            <Button
              key={mode}
              variant={transitionMode === actualMode ? "default" : "outline"}
              size="sm"
              className="flex-1 h-5 text-[9px] capitalize px-0"
              onClick={() => {
                onTransitionModeChange(actualMode);
              }}
            >
              {mode}
            </Button>
          );
        })}
      </div>
      {transitionMode !== "auto" && (
        <div className="grid grid-cols-3 gap-0.5">
          {(["IDLE", "PRECHARGE", "ACTIVE", "READ", "WRITE", "REFRESH", "HIDDEN_REFRESH"] as const).map(state => (
            <Button
              key={state}
              variant={fsmState === state ? "default" : "outline"}
              size="sm"
              className={cn("h-5 text-[8px] font-mono px-0", state === "HIDDEN_REFRESH" && "col-span-2")}
              onClick={() => {
                onForceState(state);
              }}
            >
              <ChevronRight className="w-2 h-2" />
              {state === "HIDDEN_REFRESH" ? "H_REF" : state.slice(0, 4)}
            </Button>
          ))}
        </div>
      )}
    </>
  );
}
