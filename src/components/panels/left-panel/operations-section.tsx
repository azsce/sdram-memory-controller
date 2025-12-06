"use client";

import { Button } from "@/src/components/ui/button";
import { Search, Pencil, Shuffle } from "lucide-react";
import type { CPUState } from "@/src/lib/types";
import { BurstReadSection } from "./burst-read-section";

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

/**
 * OperationsSection component for memory operations.
 *
 * Requirements: 16.1, 16.11
 * - Provides Read, Write, Random, and Burst Read operations
 * - Integrates BurstReadSection for burst read functionality
 */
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
  return (
    <>
      {/* Basic Operations */}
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

      {/* Random Access */}
      <Button
        onClick={onRandomAccess}
        variant="outline"
        size="sm"
        className="w-full h-5 text-[9px] bg-transparent"
        disabled={cpuState === "BUSY"}
      >
        <Shuffle className="w-2.5 h-2.5 mr-1" />
        Random Access
      </Button>

      {/* Burst Read Section (Requirements 16.1-16.10) */}
      <BurstReadSection
        cpuState={cpuState}
        burstLength={burstLength}
        maxBurstLength={maxBurstLength}
        isBurstDisabled={isBurstDisabled}
        onBurstLengthChange={onBurstLengthChange}
        onBurstRead={onBurstRead}
      />

      {/* Cancel Button */}
      {cpuState === "BUSY" && (
        <Button onClick={onCancel} variant="destructive" size="sm" className="w-full h-5 text-[9px]">
          Cancel
        </Button>
      )}
    </>
  );
}
