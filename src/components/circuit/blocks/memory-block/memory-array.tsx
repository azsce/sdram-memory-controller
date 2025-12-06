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
  /** Whether any refresh (not just hidden) is in progress */
  readonly isRefreshing?: boolean;
  /** Bank currently being refreshed (0-3) */
  readonly currentRefreshBank?: number;
}

const MemoryArrayComponent = ({
  memoryMatrix,
  activeBank,
  activeRow,
  activeCol,
  isHiddenRefreshing,
  currentRefreshRow,
  showCircuitView,
  isRefreshing = false,
  currentRefreshBank = 0,
}: MemoryArrayProps) => {
  const title = useMemo(
    () => (
      <text className="fill-muted-foreground text-[9px]">
        Bank {activeBank}, 16×16 Array
      </text>
    ),
    [activeBank]
  );

  // Check if refresh is happening in a different bank
  const isRefreshingDifferentBank = useMemo(
    () => isRefreshing && currentRefreshBank !== activeBank,
    [isRefreshing, currentRefreshBank, activeBank]
  );

  // Check if refresh is happening in the displayed bank
  const isRefreshingThisBank = useMemo(
    () => (isRefreshing && currentRefreshBank === activeBank) || isHiddenRefreshing,
    [isRefreshing, currentRefreshBank, activeBank, isHiddenRefreshing]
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

  // Indicator for when refresh is happening in a different bank
  const differentBankIndicator = useMemo(
    () =>
      isRefreshingDifferentBank ? (
        <g transform="translate(0, -8)">
          <rect x={0} y={0} width={DISPLAY_SIZE * CELL_SIZE} height={16} rx={3} fill="#8b5cf6" fillOpacity={0.2} />
          <text
            x={(DISPLAY_SIZE * CELL_SIZE) / 2}
            y={11}
            textAnchor="middle"
            className="fill-purple-400 text-[8px] font-medium"
          >
            Refreshing Bank {currentRefreshBank}, Row {currentRefreshRow}
          </text>
        </g>
      ) : null,
    [isRefreshingDifferentBank, currentRefreshBank, currentRefreshRow]
  );

  return (
    <g transform="translate(70, 60)">
      {title}
      {differentBankIndicator}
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
                isRefreshingThisBank={isRefreshingThisBank}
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
