"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { BURST_LENGTHS } from "./constants";

export function BurstConfig() {
  const { burstLength, setBurstLength } = useSimulationStore();

  return (
    <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-md">
      <span className="text-xs text-muted-foreground">Burst:</span>
      <Select
        value={burstLength.toString()}
        onValueChange={v => {
          setBurstLength(Number(v));
        }}
      >
        <SelectTrigger className="h-6 w-14 text-xs border-0 bg-transparent">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {BURST_LENGTHS.map(option => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
