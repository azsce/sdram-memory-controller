"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/src/lib/utils";
import type { ReadLifecycleStep, WriteLifecycleStep } from "@/src/lib/types";

interface LifecycleStepItemProps {
  readonly item: { step: ReadLifecycleStep | WriteLifecycleStep; label: string; code: string; component: string };
  readonly index: number;
  readonly isCompleted: boolean;
  readonly isCurrent: boolean;
  readonly isPending: boolean;
}

function getLifecycleIcon(isCompleted: boolean, isCurrent: boolean) {
  if (isCompleted) {
    return <CheckCircle2 className="w-3 h-3 text-green-500" />;
  }
  if (isCurrent) {
    return <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />;
  }
  return <Circle className="w-3 h-3 text-muted-foreground" />;
}

export function LifecycleStepItem({
  item,
  index,
  isCompleted,
  isCurrent,
  isPending,
}: Readonly<LifecycleStepItemProps>) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 px-2 py-0.5 rounded text-[10px]",
        isCurrent && "bg-primary/10",
        isCompleted && "opacity-50",
        isPending && "opacity-30"
      )}
    >
      <span className="w-3 flex-shrink-0">{getLifecycleIcon(isCompleted, isCurrent)}</span>
      <span className={cn("w-4 font-mono", isCurrent ? "text-primary" : "text-muted-foreground")}>{index + 1}</span>
      <span className={cn("flex-1", isCurrent ? "text-foreground font-medium" : "text-muted-foreground")}>
        {item.label}
      </span>
      <span className="font-mono text-muted-foreground text-[9px]">{item.code}</span>
      <span className="font-mono text-muted-foreground text-[9px] w-12 text-right">{item.component}</span>
      {isCurrent && <span className="text-[8px] bg-primary text-primary-foreground px-1 rounded">NOW</span>}
    </div>
  );
}
