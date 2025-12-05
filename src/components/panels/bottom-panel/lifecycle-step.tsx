import { cn } from "@/src/lib/utils";
import { getStepClass, getStepIndicatorClass } from "./utils";

interface LifecycleStepProps {
  readonly item: { step: string; label: string };
  readonly index: number;
  readonly isCompleted: boolean;
  readonly isCurrent: boolean;
}

export function LifecycleStep({ item, index, isCompleted, isCurrent }: LifecycleStepProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono border transition-all",
        getStepClass(isCompleted, isCurrent)
      )}
    >
      <span
        className={cn(
          "w-3 h-3 rounded-full flex items-center justify-center text-[7px]",
          getStepIndicatorClass(isCompleted, isCurrent)
        )}
      >
        {isCompleted ? "✓" : index + 1}
      </span>
      {item.label}
    </div>
  );
}
