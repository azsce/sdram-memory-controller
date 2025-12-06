"use client";

import { useMemo, memo } from "react";
import { cn } from "@/src/lib/utils";
import type { CellRenderProps } from "./types";
import { CELL_SIZE } from "./constants";

const CIRCUIT_OFFSET = 3;

interface CellState {
  readonly isActiveCell: boolean;
  readonly isRefreshingRowCell: boolean;
  readonly isActiveRowCell: boolean;
  readonly isCharged: boolean;
}

const getCellFill = (state: CellState): string => {
  if (state.isActiveCell) return "#22c55e";
  if (state.isRefreshingRowCell) return "#8b5cf6";
  if (state.isActiveRowCell) return "#3b82f6";
  if (state.isCharged) return "#f97316";
  return "currentColor";
};

const getCellFillOpacity = (state: CellState): number => {
  if (state.isActiveCell) return 0.5;
  if (state.isRefreshingRowCell) return 0.4;
  if (state.isActiveRowCell) return 0.2;
  if (state.isCharged) return 0.3;
  return 0.1;
};

const getCellStroke = (state: CellState): string => {
  if (state.isActiveCell) return "#22c55e";
  if (state.isRefreshingRowCell) return "#8b5cf6";
  if (state.isActiveRowCell) return "#3b82f6";
  return "currentColor";
};

const MemoryCellComponent = ({
  cell,
  rowIdx,
  colIdx,
  activeRow,
  activeCol,
  isHiddenRefreshing,
  currentRefreshRow,
  showCircuitView,
  isRefreshingThisBank = false,
}: Readonly<CellRenderProps>) => {
  const isActiveCell = useMemo(
    () => activeRow === rowIdx && activeCol === colIdx,
    [activeRow, activeCol, rowIdx, colIdx]
  );
  const isActiveRowCell = useMemo(() => activeRow === rowIdx, [activeRow, rowIdx]);
  // Highlight refresh row for both hidden refresh and regular refresh in this bank
  const isRefreshingRowCell = useMemo(
    () => (isHiddenRefreshing || isRefreshingThisBank) && currentRefreshRow === rowIdx,
    [isHiddenRefreshing, isRefreshingThisBank, currentRefreshRow, rowIdx]
  );

  const cellState: CellState = useMemo(
    () => ({
      isActiveCell,
      isRefreshingRowCell,
      isActiveRowCell,
      isCharged: cell.charged,
    }),
    [isActiveCell, isRefreshingRowCell, isActiveRowCell, cell.charged]
  );

  const cellFill = useMemo(() => getCellFill(cellState), [cellState]);
  const cellFillOpacity = useMemo(() => getCellFillOpacity(cellState), [cellState]);
  const cellStroke = useMemo(() => getCellStroke(cellState), [cellState]);

  const xPos = useMemo(() => colIdx * CELL_SIZE, [colIdx]);
  const yPos = useMemo(() => rowIdx * CELL_SIZE, [rowIdx]);
  const translateX = useMemo(() => colIdx * CELL_SIZE + CIRCUIT_OFFSET, [colIdx]);
  const translateY = useMemo(() => rowIdx * CELL_SIZE + CIRCUIT_OFFSET, [rowIdx]);

  const rectClassName = useMemo(
    () => cn("transition-all duration-150", isRefreshingRowCell && "animate-pulse"),
    [isRefreshingRowCell]
  );

  const circuitView = useMemo(
    () =>
      showCircuitView ? (
        <g transform={`translate(${String(translateX)}, ${String(translateY)})`}>
          <line x1={6} y1={2} x2={6} y2={6} stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.5} />
          <line x1={3} y1={6} x2={9} y2={6} stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.5} />
          <line x1={3} y1={8} x2={9} y2={8} stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.5} />
          <line x1={6} y1={8} x2={6} y2={12} stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.5} />
        </g>
      ) : null,
    [showCircuitView, translateX, translateY]
  );

  return (
    <g key={`${String(rowIdx)}-${String(colIdx)}`}>
      <rect
        x={xPos}
        y={yPos}
        width={CELL_SIZE - 2}
        height={CELL_SIZE - 2}
        rx={2}
        fill={cellFill}
        fillOpacity={cellFillOpacity}
        stroke={cellStroke}
        strokeOpacity={0.3}
        className={rectClassName}
      />
      {circuitView}
    </g>
  );
};

// Custom comparison function to prevent unnecessary re-renders
const arePropsEqual = (prevProps: Readonly<CellRenderProps>, nextProps: Readonly<CellRenderProps>): boolean => {
  // Only re-render if relevant props change
  return (
    prevProps.cell.charged === nextProps.cell.charged &&
    prevProps.rowIdx === nextProps.rowIdx &&
    prevProps.colIdx === nextProps.colIdx &&
    prevProps.activeRow === nextProps.activeRow &&
    prevProps.activeCol === nextProps.activeCol &&
    prevProps.isHiddenRefreshing === nextProps.isHiddenRefreshing &&
    prevProps.currentRefreshRow === nextProps.currentRefreshRow &&
    prevProps.showCircuitView === nextProps.showCircuitView &&
    prevProps.isRefreshingThisBank === nextProps.isRefreshingThisBank
  );
};

export const MemoryCell = memo(MemoryCellComponent, arePropsEqual);
