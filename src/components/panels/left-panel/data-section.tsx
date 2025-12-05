"use client";

import { Button } from "@/src/components/ui/button";
import { generateRandomByte, formatHex } from "./utils";
import { MEMORY_CONFIG } from "./constants";

const DATA_PATTERNS = [
  { label: "0x00", value: 0x00 },
  { label: "0xFF", value: 0xff },
  { label: "0xAA", value: 0xaa },
  { label: "0x55", value: 0x55 },
];

interface DataSectionProps {
  readonly selectedData: number;
  readonly onDataChange: (data: number) => void;
}

export function DataSection({ selectedData, onDataChange }: Readonly<DataSectionProps>) {
  return (
    <>
      <div className="flex items-center gap-1">
        <input
          type="range"
          min="0"
          max={MEMORY_CONFIG.MAX_DATA_VALUE}
          value={selectedData}
          onChange={e => {
            onDataChange(Number(e.target.value));
          }}
          className="flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer"
        />
        <span className="text-[10px] font-mono font-medium w-8 text-right">0x{formatHex(selectedData, 2)}</span>
      </div>
      <div className="grid grid-cols-5 gap-0.5">
        {DATA_PATTERNS.map(pattern => (
          <Button
            key={pattern.value}
            variant={selectedData === pattern.value ? "default" : "outline"}
            size="sm"
            className="h-5 text-[9px] font-mono px-0"
            onClick={() => {
              onDataChange(pattern.value);
            }}
          >
            {pattern.label}
          </Button>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="h-5 text-[9px] px-0 bg-transparent"
          onClick={() => {
            onDataChange(generateRandomByte());
          }}
        >
          Rnd
        </Button>
      </div>
    </>
  );
}
