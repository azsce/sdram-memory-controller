"use client";

import { memo, useMemo } from "react";
import { cn } from "@/src/lib/utils";

interface BankIndicatorProps {
  readonly banks: ReadonlyArray<{ readonly activeRow: number | null }>;
}

const BankIndicatorComponent = ({ banks }: BankIndicatorProps) => {
  const label = useMemo(() => <text className="fill-muted-foreground text-[10px]">Active Bank:</text>, []);

  const bankRects = useMemo(
    () =>
      [0, 1, 2, 3].map(b => {
        const isActive = banks[b]?.activeRow !== null;
        return (
          <rect
            key={b}
            x={b * 25}
            y={0}
            width={20}
            height={16}
            rx={3}
            fill={isActive ? "#22c55e" : "currentColor"}
            fillOpacity={isActive ? 0.3 : 0.1}
            stroke={isActive ? "#22c55e" : "currentColor"}
            strokeOpacity={0.5}
          />
        );
      }),
    [banks]
  );

  const bankTexts = useMemo(
    () =>
      [0, 1, 2, 3].map(b => {
        const isActive = banks[b]?.activeRow !== null;
        return (
          <text
            key={b}
            x={b * 25 + 10}
            y={12}
            textAnchor="middle"
            className={cn("text-[9px] font-mono", isActive ? "fill-green-500" : "fill-muted-foreground")}
          >
            {b}
          </text>
        );
      }),
    [banks]
  );

  return (
    <g transform="translate(10, 35)">
      {label}
      <g transform="translate(70, -8)">
        {bankRects}
        {bankTexts}
      </g>
    </g>
  );
};

export const BankIndicator = memo(BankIndicatorComponent);
