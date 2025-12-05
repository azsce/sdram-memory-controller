"use client";

import { Button } from "@/src/components/ui/button";
import { Search, Pencil, Shuffle, BookOpen } from "lucide-react";
import type { CPUState } from "@/src/lib/types";

interface OperationsSectionProps {
  readonly cpuState: CPUState;
  readonly onRead: () => void;
  readonly onWrite: () => void;
  readonly onRandomAccess: () => void;
  readonly onBurstRead: () => void;
  readonly onCancel: () => void;
}

export function OperationsSection({
  cpuState,
  onRead,
  onWrite,
  onRandomAccess,
  onBurstRead,
  onCancel,
}: Readonly<OperationsSectionProps>) {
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
        <Button onClick={onBurstRead} variant="outline" size="sm" className="h-5 text-[9px] bg-transparent">
          <BookOpen className="w-2.5 h-2.5 mr-1" />
          Burst
        </Button>
      </div>
      {cpuState === "BUSY" && (
        <Button onClick={onCancel} variant="destructive" size="sm" className="w-full h-5 text-[9px]">
          Cancel
        </Button>
      )}
    </>
  );
}
