"use client";

import type { ReadLifecycleStep, WriteLifecycleStep } from "@/src/lib/types";
import { LifecycleStepItem } from "./lifecycle-step-item";

interface LifecycleStepsProps {
  readonly lifecycle: {
    step: ReadLifecycleStep | WriteLifecycleStep;
    label: string;
    code: string;
    component: string;
  }[];
  readonly currentLifecycleStep: ReadLifecycleStep | WriteLifecycleStep | null;
  readonly completedLifecycleSteps: (ReadLifecycleStep | WriteLifecycleStep)[];
}

export function LifecycleSteps({
  lifecycle,
  currentLifecycleStep,
  completedLifecycleSteps,
}: Readonly<LifecycleStepsProps>) {
  return (
    <div className="space-y-0.5">
      {lifecycle.map((item, index) => {
        const isCompleted = completedLifecycleSteps.includes(item.step);
        const isCurrent = currentLifecycleStep === item.step;
        const isPending = !isCompleted && !isCurrent;

        return (
          <LifecycleStepItem
            key={item.step}
            item={item}
            index={index}
            isCompleted={isCompleted}
            isCurrent={isCurrent}
            isPending={isPending}
          />
        );
      })}
    </div>
  );
}
