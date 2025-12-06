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
import { BurstRefreshProgress } from "./burst-refresh-progress";

interface SenseAmpConfig {
  readonly fill: string;
  readonly fillOpacity: number;
  readonly stroke: string;
  readonly bufferText: string;
  readonly bufferTextClass: string;
}

interface ComponentActiveState {
  readonly isRowDecoderActive: boolean;
  readonly isColumnDecoderActive: boolean;
  readonly isDataOutputActive: boolean;
  readonly isDataInputActive: boolean;
  readonly includesSenseAmps: boolean;
}

interface SenseAmpParams {
  readonly isHiddenRefreshing: boolean;
  readonly includesSenseAmps: boolean;
  readonly senseAmpState: boolean;
  readonly currentRefreshRow: number;
  readonly rowBufferData: number | null;
}

const useSenseAmpConfig = (params: SenseAmpParams): SenseAmpConfig => {
  const { isHiddenRefreshing, includesSenseAmps, senseAmpState, currentRefreshRow, rowBufferData } = params;

  const senseAmpStateObj = useMemo(
    () => ({ isHiddenRefreshing, includesSenseAmps, senseAmpState }),
    [isHiddenRefreshing, includesSenseAmps, senseAmpState]
  );

  const fill = useMemo(() => getSenseAmpFill(senseAmpStateObj), [senseAmpStateObj]);
  const fillOpacity = useMemo(() => getSenseAmpFillOpacity(senseAmpStateObj), [senseAmpStateObj]);
  const stroke = useMemo(() => getSenseAmpStrokeColor(senseAmpStateObj), [senseAmpStateObj]);

  const bufferTextStateObj = useMemo(
    () => ({ isHiddenRefreshing, senseAmpState, currentRefreshRow, rowBufferData }),
    [isHiddenRefreshing, senseAmpState, currentRefreshRow, rowBufferData]
  );

  const bufferText = useMemo(() => getSenseAmpBufferText(bufferTextStateObj), [bufferTextStateObj]);

  const bufferTextClassStateObj = useMemo(
    () => ({ isHiddenRefreshing, senseAmpState }),
    [isHiddenRefreshing, senseAmpState]
  );

  const bufferTextClass = useMemo(() => getSenseAmpBufferTextClass(bufferTextClassStateObj), [bufferTextClassStateObj]);

  return { fill, fillOpacity, stroke, bufferText, bufferTextClass };
};

const useComponentActiveState = (activeComponents: readonly string[]): ComponentActiveState => {
  const isRowDecoderActive = useMemo(() => activeComponents.includes("ROW_DECODER"), [activeComponents]);
  const isColumnDecoderActive = useMemo(() => activeComponents.includes("COLUMN_DECODER"), [activeComponents]);
  const isDataOutputActive = useMemo(() => activeComponents.includes("DATA_OUTPUT_REG"), [activeComponents]);
  const isDataInputActive = useMemo(() => activeComponents.includes("DATA_INPUT_REG"), [activeComponents]);
  const includesSenseAmps = useMemo(() => activeComponents.includes("SENSE_AMPS"), [activeComponents]);

  return {
    isRowDecoderActive,
    isColumnDecoderActive,
    isDataOutputActive,
    isDataInputActive,
    includesSenseAmps,
  };
};

interface MemoryState {
  readonly activeRow: number;
  readonly activeCol: number;
  readonly activeBank: number;
  readonly senseAmpState: boolean;
  readonly rowBufferData: number | null;
  readonly isHiddenRefreshing: boolean;
  readonly currentRefreshRow: number;
}

const useMemoryState = (
  currentAddress: { row: number; column: number; bank: number } | null,
  banks: readonly { activeRow: number | null }[],
  fsmState: string,
  refreshRowCounter: number
): MemoryState => {
  const activeRow = useMemo(() => currentAddress?.row ?? -1, [currentAddress?.row]);
  const activeCol = useMemo(() => currentAddress?.column ?? -1, [currentAddress?.column]);
  const activeBank = useMemo(() => currentAddress?.bank ?? 0, [currentAddress?.bank]);
  const senseAmpState = useMemo(() => banks[activeBank]?.activeRow !== null, [banks, activeBank]);
  const rowBufferData = useMemo(() => banks[activeBank]?.activeRow, [banks, activeBank]);
  const isHiddenRefreshing = useMemo(() => fsmState === "HIDDEN_REFRESH", [fsmState]);
  const currentRefreshRow = useMemo(() => refreshRowCounter & 0xF, [refreshRowCounter]);

  return {
    activeRow,
    activeCol,
    activeBank,
    senseAmpState,
    rowBufferData,
    isHiddenRefreshing,
    currentRefreshRow,
  };
};

const MEMORY_BLOCK_WIDTH = 400;
const MEMORY_BLOCK_HEIGHT = 500;
const TITLE_Y = 25;

interface RefreshDisplayState {
  readonly isRefreshing: boolean;
  readonly currentRefreshBank: number;
  readonly currentRefreshRow: number;
  readonly isBurstRefresh: boolean;
  readonly burstRowsCompleted: number;
  readonly burstTotalRows: number;
  readonly displayedBank: number;
}

interface MemoryBlockContentProps {
  readonly isActive: boolean;
  readonly isHiddenRefreshing: boolean;
  readonly banks: ReadonlyArray<{ readonly activeRow: number | null }>;
  readonly memoryMatrix: ReadonlyArray<ReadonlyArray<ReadonlyArray<{ readonly charged: boolean }>>>;
  readonly activeBank: number;
  readonly activeRow: number;
  readonly activeCol: number;
  readonly currentRefreshRow: number;
  readonly showCircuitView: boolean;
  readonly componentState: ComponentActiveState;
  readonly senseAmpConfig: SenseAmpConfig;
  readonly senseAmpState: boolean;
  readonly dataOutputRegister: number;
  readonly dataInputRegister: number;
  readonly showValidBadge: boolean;
  readonly isCtrlPressed?: boolean;
  readonly handleComponentHover: (componentId: string, e: React.MouseEvent) => void;
  readonly handleComponentLeave: () => void;
  readonly handleComponentClick: (componentId: string, e: React.MouseEvent) => void;
  readonly refreshDisplayState: RefreshDisplayState;
}

interface BackgroundProps {
  readonly isActive: boolean;
}

const MemoryBlockBackground = ({ isActive }: BackgroundProps) => (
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
);

const MemoryBlockTitle = () => (
  <text x={MEMORY_BLOCK_WIDTH / 2} y={TITLE_Y} textAnchor="middle" className="fill-foreground text-sm font-bold">
    SDRAM Memory Array
  </text>
);

interface RefreshSectionProps {
  readonly refreshDisplayState: RefreshDisplayState;
  readonly isHiddenRefreshing: boolean;
  readonly banks: ReadonlyArray<{ readonly activeRow: number | null }>;
}

const RefreshSection = ({ refreshDisplayState, isHiddenRefreshing, banks }: RefreshSectionProps) => (
  <>
    <RefreshingBadge
      isVisible={refreshDisplayState.isRefreshing || isHiddenRefreshing}
      currentBank={refreshDisplayState.currentRefreshBank}
      currentRow={refreshDisplayState.currentRefreshRow}
      isBurstRefresh={refreshDisplayState.isBurstRefresh}
      burstRowsCompleted={refreshDisplayState.burstRowsCompleted}
      burstTotalRows={refreshDisplayState.burstTotalRows}
    />
    <BankIndicator banks={banks} />
    <BurstRefreshProgress
      isVisible={refreshDisplayState.isBurstRefresh && refreshDisplayState.isRefreshing}
      rowsCompleted={refreshDisplayState.burstRowsCompleted}
      totalRows={refreshDisplayState.burstTotalRows}
    />
  </>
);

interface DecodersAndRegistersProps {
  readonly componentState: ComponentActiveState;
  readonly activeRow: number;
  readonly isHiddenRefreshing: boolean;
  readonly currentRefreshRow: number;
  readonly isCtrlPressed?: boolean;
  readonly handleComponentHover: (componentId: string, e: React.MouseEvent) => void;
  readonly handleComponentLeave: () => void;
  readonly handleComponentClick: (componentId: string, e: React.MouseEvent) => void;
  readonly senseAmpConfig: SenseAmpConfig;
  readonly senseAmpState: boolean;
  readonly dataOutputRegister: number;
  readonly dataInputRegister: number;
  readonly showValidBadge: boolean;
}

const DecodersAndRegisters = ({
  componentState,
  activeRow,
  isHiddenRefreshing,
  currentRefreshRow,
  isCtrlPressed,
  handleComponentHover,
  handleComponentLeave,
  handleComponentClick,
  senseAmpConfig,
  senseAmpState,
  dataOutputRegister,
  dataInputRegister,
  showValidBadge,
}: DecodersAndRegistersProps) => (
  <>
    <RowDecoder
      isActive={componentState.isRowDecoderActive}
      activeRow={activeRow}
      isHiddenRefreshing={isHiddenRefreshing}
      currentRefreshRow={currentRefreshRow}
      isCtrlPressed={isCtrlPressed}
      onComponentHover={handleComponentHover}
      onComponentLeave={handleComponentLeave}
      onComponentClick={handleComponentClick}
    />
    <SenseAmplifiers
      isActive={componentState.includesSenseAmps}
      fill={senseAmpConfig.fill}
      fillOpacity={senseAmpConfig.fillOpacity}
      stroke={senseAmpConfig.stroke}
      isHiddenRefreshing={isHiddenRefreshing}
      senseAmpState={senseAmpState}
      bufferText={senseAmpConfig.bufferText}
      bufferTextClass={senseAmpConfig.bufferTextClass}
      isCtrlPressed={isCtrlPressed}
      onComponentHover={handleComponentHover}
      onComponentLeave={handleComponentLeave}
      onComponentClick={handleComponentClick}
    />
    <ColumnDecoder
      isActive={componentState.isColumnDecoderActive}
      isCtrlPressed={isCtrlPressed}
      onComponentHover={handleComponentHover}
      onComponentLeave={handleComponentLeave}
      onComponentClick={handleComponentClick}
    />
    <DataRegisters
      dataOutputRegister={dataOutputRegister}
      dataInputRegister={dataInputRegister}
      isOutputActive={componentState.isDataOutputActive}
      isInputActive={componentState.isDataInputActive}
      showValidBadge={showValidBadge}
      isCtrlPressed={isCtrlPressed}
      onComponentHover={handleComponentHover}
      onComponentLeave={handleComponentLeave}
      onComponentClick={handleComponentClick}
    />
  </>
);

const MemoryBlockContent = ({
  isActive,
  isHiddenRefreshing,
  banks,
  memoryMatrix,
  activeBank,
  activeRow,
  activeCol,
  currentRefreshRow,
  showCircuitView,
  componentState,
  senseAmpConfig,
  senseAmpState,
  dataOutputRegister,
  dataInputRegister,
  showValidBadge,
  isCtrlPressed,
  handleComponentHover,
  handleComponentLeave,
  handleComponentClick,
  refreshDisplayState,
}: MemoryBlockContentProps) => (
  <>
    <MemoryBlockBackground isActive={isActive} />
    <MemoryBlockTitle />
    <RefreshSection refreshDisplayState={refreshDisplayState} isHiddenRefreshing={isHiddenRefreshing} banks={banks} />
    <MemoryArray
      memoryMatrix={memoryMatrix}
      activeBank={activeBank}
      activeRow={activeRow}
      activeCol={activeCol}
      isHiddenRefreshing={isHiddenRefreshing}
      currentRefreshRow={currentRefreshRow}
      showCircuitView={showCircuitView}
      isRefreshing={refreshDisplayState.isRefreshing}
      currentRefreshBank={refreshDisplayState.currentRefreshBank}
    />
    <DecodersAndRegisters
      componentState={componentState}
      activeRow={activeRow}
      isHiddenRefreshing={isHiddenRefreshing}
      currentRefreshRow={currentRefreshRow}
      isCtrlPressed={isCtrlPressed}
      handleComponentHover={handleComponentHover}
      handleComponentLeave={handleComponentLeave}
      handleComponentClick={handleComponentClick}
      senseAmpConfig={senseAmpConfig}
      senseAmpState={senseAmpState}
      dataOutputRegister={dataOutputRegister}
      dataInputRegister={dataInputRegister}
      showValidBadge={showValidBadge}
    />
  </>
);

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
    refreshState,
    refreshConfig,
  } = useSimulationStore();

  const memoryState = useMemoryState(currentAddress, banks, fsmState, refreshRowCounter);
  const componentState = useComponentActiveState(activeComponents);
  const senseAmpConfig = useSenseAmpConfig({
    isHiddenRefreshing: memoryState.isHiddenRefreshing,
    includesSenseAmps: componentState.includesSenseAmps,
    senseAmpState: memoryState.senseAmpState,
    currentRefreshRow: memoryState.currentRefreshRow,
    rowBufferData: memoryState.rowBufferData,
  });

  const showValidBadge = useMemo(
    () => hiddenRefresh.priorReadDataValid && memoryState.isHiddenRefreshing,
    [hiddenRefresh.priorReadDataValid, memoryState.isHiddenRefreshing]
  );

  const refreshDisplayState: RefreshDisplayState = useMemo(
    () => ({
      isRefreshing: refreshState.isRefreshing,
      currentRefreshBank: refreshState.currentRefreshBank,
      currentRefreshRow: refreshState.currentRefreshRow,
      isBurstRefresh: refreshConfig.scheduleMethod === "BURST",
      burstRowsCompleted: refreshState.burstRowsCompleted,
      burstTotalRows: refreshState.burstTotalRows,
      displayedBank: memoryState.activeBank,
    }),
    [
      refreshState.isRefreshing,
      refreshState.currentRefreshBank,
      refreshState.currentRefreshRow,
      refreshState.burstRowsCompleted,
      refreshState.burstTotalRows,
      refreshConfig.scheduleMethod,
      memoryState.activeBank,
    ]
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

  return (
    <g transform={`translate(${String(x)}, ${String(y)})`}>
      <MemoryBlockContent
        isActive={isActive}
        isHiddenRefreshing={memoryState.isHiddenRefreshing}
        banks={banks}
        memoryMatrix={memoryMatrix}
        activeBank={memoryState.activeBank}
        activeRow={memoryState.activeRow}
        activeCol={memoryState.activeCol}
        currentRefreshRow={memoryState.currentRefreshRow}
        showCircuitView={showCircuitView}
        componentState={componentState}
        senseAmpConfig={senseAmpConfig}
        senseAmpState={memoryState.senseAmpState}
        dataOutputRegister={dataOutputRegister}
        dataInputRegister={dataInputRegister}
        showValidBadge={showValidBadge}
        isCtrlPressed={isCtrlPressed}
        handleComponentHover={handleComponentHover}
        handleComponentLeave={handleComponentLeave}
        handleComponentClick={handleComponentClick}
        refreshDisplayState={refreshDisplayState}
      />
    </g>
  );
}
