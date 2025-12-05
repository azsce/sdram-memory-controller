import { useMemo } from "react";
import type { ControlSignals, HiddenRefreshState } from "@/src/lib/types";

export function useRefreshStep(controlSignals: ControlSignals, hiddenRefresh: HiddenRefreshState) {
  return useMemo(() => {
    const isRasCycling = controlSignals.RAS_N === 0;
    if (isRasCycling) {
      return 1;
    }
    if (hiddenRefresh.cyclesRemaining > 0) {
      return 0;
    }
    return 4;
  }, [controlSignals.RAS_N, hiddenRefresh.cyclesRemaining]);
}
