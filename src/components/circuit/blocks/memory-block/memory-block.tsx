"use client";

import type React from "react";
import { useMemo, useCallback } from "react";
import { useSimulationStore } from "@/src/store/simulation-store";
import type { MemoryBlockProps } from "./types";
import {
  getSenseAmpFill,
  getSenseAmpFillOpacity,
  getSenseAmpStrokeColor,
  getSenseAmpBufferText,
  getSenseAmpBufferTextClass,
} from "./utils";
import { RefreshingBadge } from "./refreshing-badge";
import { BankIndicator } from "./bank-indicator";
import { RowDecoder } from "./row-decoder";
import { MemoryArray } from "./memory-array";
import { SenseAmplifiers } from "./sense-amplifiers";
import { ColumnDecoder } from "./column-decoder";
import { DataRegisters } from "./data-registers";
import { DISPLAY_SIZE } from "./constants";

const MEMORY_BLOCK_WIDTH = 400;
const MEMORY_BLOCK_HEIGHT = 500;
const TITLE_Y = 25;

export function MemoryBlock({
  x,
  y,
  isActive,
  activeComponents,
  showCircuitView,
  onComponentHover,
  onComponentLeave,
  onComponentClick,
  isCtrlPressed,
}: Readonly<MemoryBlockProps>) {
  const {
    memoryMatrix,
    currentAddress,
    banks,
    dataOutputRegister,
    dataInputRegister,
    hiddenRefresh,
    refreshRowCounter,
    fsmState,
  } = useSimulationStore();

  const activeRow = useMemo(() => currentAddress?.row ?? -1, [currentAddress?.row]);
  const activeCol = useMemo(() => currentAddress?.column ?? -1, [currentAddress?.column]);
  const activeBank = useMemo(() => currentAddress?.bank ?? 0, [currentAddress?.bank]);

  const senseAmpState = useMemo(() => banks[activeBank]?.activeRow !== null, [banks, activeBank]);
  const rowBufferData = useMemo(() => banks[activeBank]?.activeRow, [banks, activeBank]);

  const isHiddenRefreshing = useMemo(() => fsmState === "HIDDEN_REFRESH", [fsmState]);
  const currentRefreshRow = useMemo(() => refreshRowCounter % DISPLAY_SIZE, [refreshRowCounter]);

  const includesSenseAmps = useMemo(() => activeComponents.includes("SENSE_AMPS"), [activeComponents]);
  const senseAmpFill = useMemo(
    () => getSenseAmpFill(isHiddenRefreshing, includesSenseAmps, senseAmpState),
    [isHiddenRefreshing, includesSenseAmps, senseAmpState]
  );
  const senseAmpFillOpacity = useMemo(
    () => getSenseAmpFillOpacity(isHiddenRefreshing, includesSenseAmps, senseAmpState),
    [isHiddenRefreshing, includesSenseAmps, senseAmpState]
  );
  const senseAmpStroke = useMemo(
    () => getSenseAmpStrokeColor(isHiddenRefreshing, includesSenseAmps, senseAmpState),
    [isHiddenRefreshing, includesSenseAmps, senseAmpState]
  );
  const senseAmpBufferText = useMemo(
    () => getSenseAmpBufferText(isHiddenRefreshing, senseAmpState, currentRefreshRow, rowBufferData),
    [isHiddenRefreshing, senseAmpState, currentRefreshRow, rowBufferData]
  );
  const senseAmpBufferTextClass = useMemo(
    () => getSenseAmpBufferTextClass(isHiddenRefreshing, senseAmpState),
    [isHiddenRefreshing, senseAmpState]
  );

  const isRowDecoderActive = useMemo(() => activeComponents.includes("ROW_DECODER"), [activeComponents]);
  const isColumnDecoderActive = useMemo(() => activeComponents.includes("COLUMN_DECODER"), [activeComponents]);
  const isDataOutputActive = useMemo(() => activeComponents.includes("DATA_OUTPUT_REG"), [activeComponents]);
  const isDataInputActive = useMemo(() => activeComponents.includes("DATA_INPUT_REG"), [activeComponents]);
  const showValidBadge = useMemo(
    () => hiddenRefresh.priorReadDataValid && isHiddenRefreshing,
    [hiddenRefresh.priorReadDataValid, isHiddenRefreshing]
  );

  const handleComponentHover = useCallback(
    (componentId: string, e: React.MouseEvent) => {
      onComponentHover?.(componentId, e);
    },
    [onComponentHover]
  );

  const handleComponentLeave = useCallback(() => {
    onComponentLeave?.();
  }, [onComponentLeave]);

  const handleComponentClick = useCallback(
    (componentId: string, e: React.MouseEvent) => {
      onComponentClick?.(componentId, e);
    },
    [onComponentClick]
  );

  const background = useMemo(
    () => (
      <rect
        x={0}
        y={0}
        width={MEMORY_BLOCK_WIDTH}
        height={MEMORY_BLOCK_HEIGHT}
        rx={8}
        fill="url(#memoryGradient)"
        stroke={isActive ? "#f97316" : "currentColor"}
        strokeWidth={isActive ? 2 : 1}
        className="transition-all duration-300"
        filter={isActive ? "url(#glow)" : undefined}
      />
    ),
    [isActive]
  );

  const title = useMemo(
    () => (
      <text x={MEMORY_BLOCK_WIDTH / 2} y={TITLE_Y} textAnchor="middle" className="fill-foreground text-sm font-bold">
        SDRAM Memory Array
      </text>
    ),
    []
  );

  return (
    <g transform={`translate(${String(x)}, ${String(y)})`}>
      {background}
      {title}

      <RefreshingBadge isVisible={isHiddenRefreshing} />

      <BankIndicator banks={banks} />

      <RowDecoder
        isActive={isRowDecoderActive}
        activeRow={activeRow}
        isHiddenRefreshing={isHiddenRefreshing}
        currentRefreshRow={currentRefreshRow}
        isCtrlPressed={isCtrlPressed}
        onComponentHover={handleComponentHover}
        onComponentLeave={handleComponentLeave}
        onComponentClick={handleComponentClick}
      />

      <MemoryArray
        memoryMatrix={memoryMatrix}
        activeRow={activeRow}
        activeCol={activeCol}
        isHiddenRefreshing={isHiddenRefreshing}
        currentRefreshRow={currentRefreshRow}
        showCircuitView={showCircuitView}
      />

      <SenseAmplifiers
        isActive={includesSenseAmps}
        fill={senseAmpFill}
        fillOpacity={senseAmpFillOpacity}
        stroke={senseAmpStroke}
        isHiddenRefreshing={isHiddenRefreshing}
        senseAmpState={senseAmpState}
        bufferText={senseAmpBufferText}
        bufferTextClass={senseAmpBufferTextClass}
        isCtrlPressed={isCtrlPressed}
        onComponentHover={handleComponentHover}
        onComponentLeave={handleComponentLeave}
        onComponentClick={handleComponentClick}
      />

      <ColumnDecoder
        isActive={isColumnDecoderActive}
        isCtrlPressed={isCtrlPressed}
        onComponentHover={handleComponentHover}
        onComponentLeave={handleComponentLeave}
        onComponentClick={handleComponentClick}
      />

      <DataRegisters
        dataOutputRegister={dataOutputRegister}
        dataInputRegister={dataInputRegister}
        isOutputActive={isDataOutputActive}
        isInputActive={isDataInputActive}
        showValidBadge={showValidBadge}
        isCtrlPressed={isCtrlPressed}
        onComponentHover={handleComponentHover}
        onComponentLeave={handleComponentLeave}
        onComponentClick={handleComponentClick}
      />
    </g>
  );
}
