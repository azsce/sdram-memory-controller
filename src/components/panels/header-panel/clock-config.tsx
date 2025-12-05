"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { CLOCK_FREQUENCIES } from "./constants";

export function ClockConfig() {
  const { clockFrequency, setClockFrequency } = useSimulationStore();

  return (
    <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-md">
      <span className="text-xs text-muted-foreground">CLK:</span>
      <Select
        value={clockFrequency.toString()}
        onValueChange={v => {
          setClockFrequency(Number(v));
        }}
      >
        <SelectTrigger className="h-6 w-24 text-xs border-0 bg-transparent">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CLOCK_FREQUENCIES.map(option => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
