"use client";

import { Button } from "@/src/components/ui/button";
import type { BankState } from "@/src/lib/types";
import { MEMORY_CONFIG } from "./constants";

const ADDRESS_PRESETS = [
  0x0000, // Bank 0, Row 0, Col 0
  0x0100, // Bank 1, Row 0, Col 0
  0x0200, // Bank 2, Row 0, Col 0
  0x0300, // Bank 3, Row 0, Col 0
  0x00F0, // Bank 0, Row 15, Col 0
  0x000F, // Bank 0, Row 0, Col 15
  0x03FF, // Bank 3, Row 15, Col 15 (max address)
  0x0155, // Bank 1, Row 5, Col 5 (example)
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
            const value = Number(e.target.value);
            // Clamp to valid range
            const clampedValue = Math.max(0, Math.min(value, MEMORY_CONFIG.MAX_ROWS));
            onRowChange(clampedValue);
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
            const value = Number(e.target.value);
            // Clamp to valid range
            const clampedValue = Math.max(0, Math.min(value, MEMORY_CONFIG.MAX_COLUMNS));
            onColumnChange(clampedValue);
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
