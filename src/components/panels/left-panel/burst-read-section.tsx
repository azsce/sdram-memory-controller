"use client";

import { Button } from "@/src/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { BookOpen } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/src/components/ui/tooltip";
import type { CPUState } from "@/src/lib/types";

/**
 * Props for the BurstReadSection component.
 * Requirements: 16.1-16.10
 */
interface BurstReadSectionProps {
  /** Current CPU state to determine if operations are allowed */
  readonly cpuState: CPUState;
  /** Current burst length selection */
  readonly burstLength: number;
  /** Maximum burst length based on selected column (Requirements 16.2-16.8) */
  readonly maxBurstLength: number;
  /** Whether burst is disabled (column 15) (Requirements 16.3) */
  readonly isBurstDisabled: boolean;
  /** Callback to change burst length */
  readonly onBurstLengthChange: (length: number) => void;
  /** Callback to initiate burst read operation */
  readonly onBurstRead: () => void;
  /** Whether burst length was auto-reduced (for tooltip) */
  readonly wasAutoReduced?: boolean;
}

/**
 * BurstReadSection component for burst read operations.
 *
 * Requirements: 16.1-16.10
 * - Displays burst length selector with dynamic max based on column
 * - Shows "Burst Read" button
 * - Disables burst when column is 15 (row boundary)
 * - Auto-reduces burst length when column changes
 */
export function BurstReadSection({
  cpuState,
  burstLength,
  maxBurstLength,
  isBurstDisabled,
  onBurstLengthChange,
  onBurstRead,
  wasAutoReduced = false,
}: Readonly<BurstReadSectionProps>) {
  // Generate burst length options based on max (Requirements 16.2-16.8)
  const burstLengthOptions = Array.from({ length: maxBurstLength }, (_, i) => i + 1);
  const isDisabled = cpuState === "BUSY" || isBurstDisabled;

  return (
    <div className="space-y-1">
      {/* Burst Length Selector (Requirements 16.1-16.10) */}
      <div className="flex items-center gap-1">
        <span className="text-[9px] text-muted-foreground whitespace-nowrap">Burst Len:</span>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="inline-flex flex-1">
                <Select
                  value={String(burstLength)}
                  onValueChange={v => {
                    onBurstLengthChange(Number(v));
                  }}
                  disabled={isDisabled}
                >
                  <SelectTrigger className="h-5 w-full text-[9px]">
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
              </span>
            </TooltipTrigger>
            {wasAutoReduced && (
              <TooltipContent>
                <p>Burst length reduced to {burstLength} (row boundary)</p>
              </TooltipContent>
            )}
          </Tooltip>
        </TooltipProvider>
        <span className="text-[9px] text-muted-foreground whitespace-nowrap">
          / {isBurstDisabled ? "N/A" : maxBurstLength}
        </span>
      </div>

      {/* Burst Read Button (Requirements 16.1, 16.11) */}
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex w-full">
              <Button
                onClick={onBurstRead}
                variant="outline"
                size="sm"
                className="h-6 w-full text-[9px] bg-transparent"
                disabled={isDisabled}
              >
                <BookOpen className="w-3 h-3 mr-1" />
                Burst Read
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
  );
}
