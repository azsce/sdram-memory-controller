"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { CAS_LATENCIES } from "./constants";

export function CasLatencyConfig() {
  const { timingConfig, setTimingConfig } = useSimulationStore();

  return (
    <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-md">
      <span className="text-xs text-muted-foreground">CL:</span>
      <Select
        value={timingConfig.CL.toString()}
        onValueChange={v => {
          setTimingConfig({ CL: Number(v) });
        }}
      >
        <SelectTrigger className="h-6 w-12 text-xs border-0 bg-transparent">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {CAS_LATENCIES.map(option => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
