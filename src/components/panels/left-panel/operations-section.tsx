"use client";

import { Button } from "@/src/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { Search, Pencil, Shuffle, BookOpen } from "lucide-react";
import type { CPUState } from "@/src/lib/types";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/src/components/ui/tooltip";

interface OperationsSectionProps {
  readonly cpuState: CPUState;
  readonly onRead: () => void;
  readonly onWrite: () => void;
  readonly onRandomAccess: () => void;
  readonly onBurstRead: () => void;
  readonly onCancel: () => void;
  /** Current burst length selection (Requirements 16.1-16.10) */
  readonly burstLength: number;
  /** Maximum burst length based on selected column */
  readonly maxBurstLength: number;
  /** Whether burst is disabled (column 15) */
  readonly isBurstDisabled: boolean;
  /** Callback to change burst length */
  readonly onBurstLengthChange: (length: number) => void;
}

export function OperationsSection({
  cpuState,
  onRead,
  onWrite,
  onRandomAccess,
  onBurstRead,
  onCancel,
  burstLength,
  maxBurstLength,
  isBurstDisabled,
  onBurstLengthChange,
}: Readonly<OperationsSectionProps>) {
  // Generate burst length options based on max (Requirements 16.2-16.8)
  const burstLengthOptions = Array.from({ length: maxBurstLength }, (_, i) => i + 1);

  return (
    <>
      <div className="grid grid-cols-2 gap-1">
        <Button onClick={onRead} disabled={cpuState === "BUSY"} size="sm" className="h-7 text-[10px]">
          <Search className="w-3 h-3 mr-1" />
          Read
        </Button>
        <Button
          onClick={onWrite}
          disabled={cpuState === "BUSY"}
          variant="secondary"
          size="sm"
          className="h-7 text-[10px]"
        >
          <Pencil className="w-3 h-3 mr-1" />
          Write
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <Button onClick={onRandomAccess} variant="outline" size="sm" className="h-5 text-[9px] bg-transparent">
          <Shuffle className="w-2.5 h-2.5 mr-1" />
          Random
        </Button>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex">
                <Button
                  onClick={onBurstRead}
                  variant="outline"
                  size="sm"
                  className="h-5 text-[9px] bg-transparent"
                  disabled={cpuState === "BUSY" || isBurstDisabled}
                >
                  <BookOpen className="w-2.5 h-2.5 mr-1" />
                  Burst
                </Button>
              </span>
            </TooltipTrigger>
            {isBurstDisabled && (
              <TooltipContent>
                <p>Burst disabled at column 15 (row boundary)</p>
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
      </div>
      {/* Burst Length Selector (Requirements 16.1-16.10) */}
      <div className="flex items-center gap-1">
        <span className="text-[9px] text-muted-foreground">Burst:</span>
        <Select
          value={String(burstLength)}
          onValueChange={v => {
            onBurstLengthChange(Number(v));
          }}
          disabled={isBurstDisabled || cpuState === "BUSY"}
        >
          <SelectTrigger className="h-5 w-14 text-[9px]">
            <SelectValue placeholder={isBurstDisabled ? "N/A" : String(burstLength)} />
          </SelectTrigger>
          <SelectContent>
            {burstLengthOptions.map(len => (
              <SelectItem key={len} value={String(len)} className="text-[9px]">
                {len}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-[9px] text-muted-foreground">/ {isBurstDisabled ? "N/A" : maxBurstLength}</span>
      </div>
      {cpuState === "BUSY" && (
        <Button onClick={onCancel} variant="destructive" size="sm" className="w-full h-5 text-[9px]">
          Cancel
        </Button>
      )}
    </>
  );
}
