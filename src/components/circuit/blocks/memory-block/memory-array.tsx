"use client";

import { memo, useMemo } from "react";
import { MemoryCell } from "./memory-cell";
import { DISPLAY_SIZE, CELL_SIZE } from "./constants";

interface MemoryArrayProps {
  readonly memoryMatrix: ReadonlyArray<ReadonlyArray<ReadonlyArray<{ readonly charged: boolean }>>>;
  readonly activeBank: number;
  readonly activeRow: number;
  readonly activeCol: number;
  readonly isHiddenRefreshing: boolean;
  readonly currentRefreshRow: number;
  readonly showCircuitView: boolean;
}

const MemoryArrayComponent = ({
  memoryMatrix,
  activeBank,
  activeRow,
  activeCol,
  isHiddenRefreshing,
  currentRefreshRow,
  showCircuitView,
}: MemoryArrayProps) => {
  const title = useMemo(
    () => (
      <text className="fill-muted-foreground text-[9px]">
        Bank {activeBank}, 16×16 Array
      </text>
    ),
    [activeBank]
  );

  const rowLabel = useMemo(
    () => (
      <text x={-5} y={150} className="fill-muted-foreground text-[8px]" transform="rotate(-90, -5, 150)">
        Rows
      </text>
    ),
    []
  );

  const columnLabel = useMemo(
    () => (
      <text
        x={145}
        y={String(DISPLAY_SIZE * CELL_SIZE + 22)}
        textAnchor="middle"
        className="fill-muted-foreground text-[8px]"
      >
        Columns
      </text>
    ),
    []
  );

  const bankMemory = memoryMatrix[activeBank] || [];

  return (
    <g transform="translate(70, 60)">
      {title}
      <g transform="translate(0, 12)">
        {bankMemory.map((row, rowIdx) => (
          <g key={rowIdx}>
            {row.map((cell, colIdx) => (
              <MemoryCell
                key={`${String(rowIdx)}-${String(colIdx)}`}
                cell={cell}
                rowIdx={rowIdx}
                colIdx={colIdx}
                activeRow={activeRow}
                activeCol={activeCol}
                isHiddenRefreshing={isHiddenRefreshing}
                currentRefreshRow={currentRefreshRow}
                showCircuitView={showCircuitView}
              />
            ))}
          </g>
        ))}
      </g>
      {rowLabel}
      {columnLabel}
    </g>
  );
};

export const MemoryArray = memo(MemoryArrayComponent);
