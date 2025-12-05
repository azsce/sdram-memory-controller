"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { SPEED_OPTIONS } from "./constants";

export function SpeedControl() {
  const { speed, setSpeed } = useSimulationStore();

  return (
    <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-md">
      <span className="text-xs text-muted-foreground">Speed:</span>
      <Select
        value={speed.toString()}
        onValueChange={v => {
          setSpeed(Number(v));
        }}
      >
        <SelectTrigger className="h-6 w-16 text-xs border-0 bg-transparent">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SPEED_OPTIONS.map(option => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
