"use client";

import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import type { RefreshMode } from "@/src/lib/types";

interface RefreshModeSelectorProps {
  readonly refreshMode: RefreshMode;
  readonly onRefreshModeChange: (mode: RefreshMode) => void;
}

export function RefreshModeSelector({ refreshMode, onRefreshModeChange }: Readonly<RefreshModeSelectorProps>) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-[10px] text-muted-foreground w-10">Mode:</span>
      <div className="flex-1 grid grid-cols-3 gap-0.5">
        {(["AUTO", "HIDDEN", "SELF"] as const).map(mode => (
          <Button
            key={mode}
            variant={refreshMode === mode ? "default" : "outline"}
            size="sm"
            className={cn(
              "h-5 text-[9px] px-0",
              refreshMode === mode && mode === "HIDDEN" && "bg-purple-600 hover:bg-purple-700"
            )}
            onClick={() => {
              onRefreshModeChange(mode);
            }}
          >
            {mode}
          </Button>
        ))}
      </div>
    </div>
  );
}
