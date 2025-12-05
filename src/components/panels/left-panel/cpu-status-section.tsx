"use client";

import { cn } from "@/src/lib/utils";
import type { CPUState, DecomposedAddress, SimulationError } from "@/src/lib/types";
import { formatHex } from "./utils";

interface CPUStatusSectionProps {
  readonly cpuState: CPUState;
  readonly currentAddress: DecomposedAddress | null;
  readonly lastReadData: number | null;
  readonly errors: SimulationError[];
}

export function CPUStatusSection({ cpuState, currentAddress, lastReadData, errors }: Readonly<CPUStatusSectionProps>) {
  return (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-muted-foreground">State:</span>
        <span
          className={cn(
            "text-[10px] font-mono px-1.5 py-0.5 rounded",
            cpuState === "IDLE" && "bg-green-500/20 text-green-500",
            cpuState === "BUSY" && "bg-yellow-500/20 text-yellow-500",
            cpuState === "STALLED" && "bg-orange-500/20 text-orange-500",
            cpuState === "ERROR" && "bg-red-500/20 text-red-500"
          )}
        >
          {cpuState}
        </span>
      </div>

      {currentAddress && (
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-muted-foreground">Addr:</span>
          <span className="font-mono">
            0x{formatHex(currentAddress.fullAddress, 8)} (B{currentAddress.bank}/R{currentAddress.row}/C
            {currentAddress.column})
          </span>
        </div>
      )}

      {lastReadData !== null && (
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-muted-foreground">Last Read:</span>
          <span className="font-mono font-medium text-green-500">0x{formatHex(lastReadData, 2)}</span>
        </div>
      )}

      {errors.length > 0 && (
        <div className="p-1 bg-red-500/10 rounded text-[10px] text-red-500">{errors[errors.length - 1].message}</div>
      )}
    </>
  );
}
