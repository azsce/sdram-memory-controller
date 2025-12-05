"use client";

import type { ControlSignals, HiddenRefreshState } from "@/src/lib/types";
import { HIDDEN_REFRESH_LIFECYCLE } from "./constants";
import { RefreshProgress } from "./refresh-progress";
import { RefreshStepItem } from "./refresh-step-item";
import { useRefreshStep } from "./use-refresh-step";

interface HiddenRefreshPanelProps {
  readonly hiddenRefresh: HiddenRefreshState;
  readonly totalRowsToRefresh: number;
  readonly controlSignals: ControlSignals;
}

export function HiddenRefreshPanel({
  hiddenRefresh,
  totalRowsToRefresh,
  controlSignals,
}: Readonly<HiddenRefreshPanelProps>) {
  const currentStep = useRefreshStep(controlSignals, hiddenRefresh);

  return (
    <div className="p-2 bg-purple-500/10 border border-purple-500/30 rounded space-y-1">
      <RefreshProgress hiddenRefresh={hiddenRefresh} totalRowsToRefresh={totalRowsToRefresh} />

      <div className="mt-2 space-y-0.5">
        {HIDDEN_REFRESH_LIFECYCLE.map((item, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;

          return (
            <RefreshStepItem
              key={item.step}
              item={item}
              index={index}
              isCompleted={isCompleted}
              isCurrent={isCurrent}
            />
          );
        })}
      </div>
    </div>
  );
}
