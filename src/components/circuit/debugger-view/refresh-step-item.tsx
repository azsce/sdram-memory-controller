"use client";

import { CheckCircle2, Circle } from "lucide-react";
import { cn } from "@/src/lib/utils";

interface RefreshStepItemProps {
  readonly item: { step: string; label: string; code: string; component: string };
  readonly index: number;
  readonly isCompleted: boolean;
  readonly isCurrent: boolean;
}

function getStepIcon(isCompleted: boolean, isCurrent: boolean) {
  if (isCompleted) {
    return <CheckCircle2 className="w-3 h-3 text-purple-400" />;
  }
  if (isCurrent) {
    return <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />;
  }
  return <Circle className="w-3 h-3 text-muted-foreground" />;
}

export function RefreshStepItem({ item, index, isCompleted, isCurrent }: Readonly<RefreshStepItemProps>) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 px-2 py-0.5 rounded text-[10px]",
        isCurrent && "bg-purple-500/20",
        isCompleted && "opacity-50"
      )}
    >
      <span className="w-3 flex-shrink-0">{getStepIcon(isCompleted, isCurrent)}</span>
      <span className={cn("w-4 font-mono", isCurrent ? "text-purple-400" : "text-muted-foreground")}>{index + 1}</span>
      <span className={cn("flex-1", isCurrent ? "text-purple-300" : "text-muted-foreground")}>{item.label}</span>
      <span className="font-mono text-muted-foreground text-[9px]">{item.code}</span>
      <span className="font-mono text-muted-foreground text-[9px] w-12 text-right">{item.component}</span>
    </div>
  );
}
