"use client";

import { Button } from "@/src/components/ui/button";
import type { BankState } from "@/src/lib/types";
import { MEMORY_CONFIG } from "./constants";

const ADDRESS_PRESETS = [
  0x00000000, 0x00001000, 0x00002000, 0x00003000, 0x01000000, 0x01001000, 0x02000000, 0x03000000,
];

interface AddressSelectionSectionProps {
  readonly selectedBank: number;
  readonly selectedRow: number;
  readonly selectedColumn: number;
  readonly banks: BankState[];
  readonly onBankChange: (bank: number) => void;
  readonly onRowChange: (row: number) => void;
  readonly onColumnChange: (column: number) => void;
  readonly onQuickAddress: (addr: number) => void;
}

export function AddressSelectionSection({
  selectedBank,
  selectedRow,
  selectedColumn,
  banks,
  onBankChange,
  onRowChange,
  onColumnChange,
  onQuickAddress,
}: Readonly<AddressSelectionSectionProps>) {
  return (
    <>
      {/* Bank */}
      <div className="flex items-center gap-1">
        <span className="text-[10px] text-muted-foreground w-8">Bank:</span>
        <div className="flex-1 grid grid-cols-4 gap-0.5">
          {Array.from({ length: MEMORY_CONFIG.MAX_BANKS }, (_, i) => i).map(bank => (
            <Button
              key={bank}
              variant={selectedBank === bank ? "default" : "outline"}
              size="sm"
              className="h-5 text-[10px] px-0"
              onClick={() => {
                onBankChange(bank);
              }}
            >
              {bank}
              {banks[bank].activeRow !== null && <span className="ml-0.5 w-1 h-1 rounded-full bg-green-500" />}
            </Button>
          ))}
        </div>
      </div>

      {/* Row */}
      <div className="flex items-center gap-1">
        <span className="text-[10px] text-muted-foreground w-8">Row:</span>
        <input
          type="range"
          min="0"
          max={MEMORY_CONFIG.MAX_ROWS}
          value={selectedRow}
          onChange={e => {
            onRowChange(Number(e.target.value));
          }}
          className="flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer"
        />
        <span className="text-[10px] font-mono w-10 text-right">{selectedRow}</span>
      </div>

      {/* Column */}
      <div className="flex items-center gap-1">
        <span className="text-[10px] text-muted-foreground w-8">Col:</span>
        <input
          type="range"
          min="0"
          max={MEMORY_CONFIG.MAX_COLUMNS}
          value={selectedColumn}
          onChange={e => {
            onColumnChange(Number(e.target.value));
          }}
          className="flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer"
        />
        <span className="text-[10px] font-mono w-10 text-right">{selectedColumn}</span>
      </div>

      {/* Quick Addresses */}
      <div className="grid grid-cols-4 gap-0.5">
        {ADDRESS_PRESETS.slice(0, 4).map(addr => (
          <Button
            key={addr}
            variant="outline"
            size="sm"
            className="h-4 text-[8px] font-mono px-0 bg-transparent"
            onClick={() => {
              onQuickAddress(addr);
            }}
          >
            {addr.toString(16).slice(0, 4)}
          </Button>
        ))}
      </div>
    </>
  );
}
