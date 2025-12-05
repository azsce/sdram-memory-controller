"use client";

import { cn } from "@/src/lib/utils";
import type { BankState } from "@/src/lib/types";

interface BankStatusSectionProps {
  readonly banks: BankState[];
}

export function BankStatusSection({ banks }: Readonly<BankStatusSectionProps>) {
  return (
    <div className="grid grid-cols-4 gap-1">
      {banks.map(bank => (
        <div
          key={bank.id}
          className={cn(
            "p-1 rounded border text-center",
            bank.isActive ? "border-green-500/50 bg-green-500/10" : "border-border"
          )}
        >
          <div className="text-[10px] font-medium">B{bank.id}</div>
          <div className={cn("text-[8px]", bank.isActive ? "text-green-500" : "text-muted-foreground")}>
            {bank.isActive ? `R${(bank.activeRow ?? "").toString()}` : "IDLE"}
          </div>
        </div>
      ))}
    </div>
  );
}
