"use client";

import { useMemo } from "react";
import { cn } from "@/src/lib/utils";
import type { CellRenderProps } from "./types";
import { DISPLAY_SIZE, CELL_SIZE } from "./constants";

const CIRCUIT_OFFSET = 3;

export function MemoryCell({
  cell,
  rowIdx,
  colIdx,
  activeRow,
  activeCol,
  isHiddenRefreshing,
  currentRefreshRow,
  showCircuitView,
}: Readonly<CellRenderProps>) {
  const isActiveCell = useMemo(
    () => activeRow % DISPLAY_SIZE === rowIdx && activeCol % DISPLAY_SIZE === colIdx,
    [activeRow, activeCol, rowIdx, colIdx]
  );
  const isActiveRowCell = useMemo(() => activeRow % DISPLAY_SIZE === rowIdx, [activeRow, rowIdx]);
  const isRefreshingRowCell = useMemo(
    () => isHiddenRefreshing && currentRefreshRow === rowIdx,
    [isHiddenRefreshing, currentRefreshRow, rowIdx]
  );

  const cellFill = useMemo(() => {
    if (isActiveCell) return "#22c55e";
    if (isRefreshingRowCell) return "#8b5cf6";
    if (isActiveRowCell) return "#3b82f6";
    if (cell.charged) return "#f97316";
    return "currentColor";
  }, [isActiveCell, isRefreshingRowCell, isActiveRowCell, cell.charged]);

  const cellFillOpacity = useMemo(() => {
    if (isActiveCell) return 0.5;
    if (isRefreshingRowCell) return 0.4;
    if (isActiveRowCell) return 0.2;
    if (cell.charged) return 0.3;
    return 0.1;
  }, [isActiveCell, isRefreshingRowCell, isActiveRowCell, cell.charged]);

  const cellStroke = useMemo(() => {
    if (isActiveCell) return "#22c55e";
    if (isRefreshingRowCell) return "#8b5cf6";
    if (isActiveRowCell) return "#3b82f6";
    return "currentColor";
  }, [isActiveCell, isRefreshingRowCell, isActiveRowCell]);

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
}
