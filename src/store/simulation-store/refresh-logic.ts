/**
 * Core Refresh Logic Module
 *
 * Implements the Memory Controller's refresh management logic.
 * ALL refresh operations are managed automatically by the Memory Controller.
 * The CPU has zero knowledge of refresh timing, state, or counters.
 *
 * Supports three trigger signaling patterns (Requirements 10-12):
 * - CBR (CAS-before-RAS): Automatic timing-based trigger with internal counter
 * - RAS-Only: Controller supplies bank/row address on address bus
 * - Hidden: Extends READ cycle to perform refresh (piggyback)
 */

import type { SimulationState, RefreshConfig, RefreshState, MemoryCell, ControlSignals } from "@/src/lib/types";
import {
  type BankIndex,
  type RowIndex,
  type Tick,
  type TickDuration,
  unsafeBankIndex,
  unsafeRowIndex,
  unsafeTick,
  unsafeTickDuration,
  incrementRowIndex,
  addTicks,
} from "@/src/lib/branded-types";
import { TOTAL_ROWS } from "./refresh-config";
import {
  generateCBRSignaling,
  generateRASOnlySignaling,
  generateHiddenRefreshSignaling,
  type RefreshSignalingState,
} from "./refresh-signaling";

// ============================================================================
// SHARED REFRESH STATE BUILDERS (eliminates code duplication)
// ============================================================================

/** Control signals for idle state */
const IDLE_SIGNALS = { RAS_N: 1, CAS_N: 1, WE_N: 1, CS_N: 1 } as const;

interface RefreshCompletionState {
  memoryMatrix: MemoryCell[][][];
  refreshState: RefreshState;
  cpuState: "IDLE";
  isRefreshing: false;
  fsmState: "IDLE";
  controlSignals: typeof IDLE_SIGNALS;
  activeComponents: never[];
}

function buildRefreshCompletionState(
  newMatrix: MemoryCell[][][],
  newRefreshState: RefreshState
): RefreshCompletionState {
  return {
    memoryMatrix: newMatrix,
    refreshState: newRefreshState,
    cpuState: "IDLE",
    isRefreshing: false,
    fsmState: "IDLE",
    controlSignals: IDLE_SIGNALS,
    activeComponents: [],
  };
}

interface RefreshStartState {
  cpuState: "STALLED";
  isRefreshing: true;
  refreshState: RefreshState;
  fsmState: "REFRESH";
  controlSignals: ControlSignals;
  currentWaitTicks: number;
  activeComponents: string[];
}

// Note: buildRefreshStartState is kept for backward compatibility but
// buildRefreshStartStateWithSignaling is preferred for trigger-method-aware refresh

// ============================================================================
// 3.1 REFRESH TIMER AND SCHEDULING (Requirements 9.1-9.7)
// ============================================================================

/**
 * Checks if refresh is due based on current tick and configuration.
 * This is an internal Memory Controller function - CPU has no visibility.
 */
export function checkRefreshDue(tick: Tick, refreshState: RefreshState): boolean {
  if (refreshState.isRefreshing) {
    return false;
  }
  return tick >= refreshState.nextRefreshTick;
}

/**
 * Calculates the next refresh tick based on schedule method.
 */
export function calculateNextRefreshTick(
  currentTick: Tick,
  config: RefreshConfig
): Tick {
  const interval = config.scheduleMethod === "DISTRIBUTED"
    ? config.distributedInterval
    : config.burstPeriod;
  return addTicks(currentTick, unsafeTickDuration(interval));
}

/**
 * Updates refresh timer countdown.
 */
export function updateRefreshTimer(
  refreshState: RefreshState,
  tick: Tick
): TickDuration {
  const ticksUntilRefresh = refreshState.nextRefreshTick - tick;
  return unsafeTickDuration(Math.max(0, ticksUntilRefresh));
}

/**
 * Determines if we're in distributed or burst scheduling mode
 * and returns appropriate scheduling parameters.
 */
export interface SchedulingParams {
  rowsToRefresh: number;
  ticksRequired: number;
  blockAllOperations: boolean;
}

export function getSchedulingParams(config: RefreshConfig): SchedulingParams {
  if (config.scheduleMethod === "DISTRIBUTED") {
    return { rowsToRefresh: 1, ticksRequired: config.tRFC, blockAllOperations: false };
  }
  return { rowsToRefresh: TOTAL_ROWS, ticksRequired: TOTAL_ROWS * config.tRFC, blockAllOperations: true };
}

// ============================================================================
// 3.2 REFRESH EXECUTION LOGIC (Requirements 13.1-13.10)
// ============================================================================

/**
 * Increments refresh counters with proper wrapping.
 * Bank wraps at 4 (& 0x3), Row wraps at 16 (& 0xF).
 */
export function incrementRefreshCounters(
  currentBank: BankIndex,
  currentRow: RowIndex
): { bank: BankIndex; row: RowIndex } {
  const newRow = incrementRowIndex(currentRow);
  if (newRow === 0) {
    const newBank = unsafeBankIndex((currentBank + 1) & 0x3);
    return { bank: newBank, row: newRow };
  }
  return { bank: currentBank, row: newRow };
}

/**
 * Marks all cells in a specific row as charged (refreshed).
 */
export function refreshMemoryRow(
  memoryMatrix: MemoryCell[][][],
  bank: BankIndex,
  row: RowIndex
): MemoryCell[][][] {
  return memoryMatrix.map((bankData, bankIdx) => {
    if (bankIdx !== bank) return bankData;
    return bankData.map((rowData, rowIdx) => {
      if (rowIdx !== row) return rowData;
      return rowData.map(cell => ({ ...cell, charged: true }));
    });
  });
}

interface RefreshOperationResult {
  memoryMatrix: MemoryCell[][][];
  refreshState: RefreshState;
}

/**
 * Core refresh operation - refreshes one row and updates counters.
 * Used by both burst and distributed refresh modes.
 */
function executeRowRefresh(
  memoryMatrix: MemoryCell[][][],
  refreshState: RefreshState
): RefreshOperationResult {
  const bank = unsafeBankIndex(refreshState.currentRefreshBank);
  const row = unsafeRowIndex(refreshState.currentRefreshRow);

  const newMemoryMatrix = refreshMemoryRow(memoryMatrix, bank, row);
  const { bank: newBank, row: newRow } = incrementRefreshCounters(bank, row);

  return {
    memoryMatrix: newMemoryMatrix,
    refreshState: {
      ...refreshState,
      currentRefreshBank: newBank,
      currentRefreshRow: newRow,
      totalRefreshesCompleted: refreshState.totalRefreshesCompleted + 1,
    },
  };
}

/**
 * Executes a single refresh operation on the specified bank/row.
 */
export function executeRefreshOperation(
  memoryMatrix: MemoryCell[][][],
  refreshState: RefreshState
): RefreshOperationResult {
  return executeRowRefresh(memoryMatrix, refreshState);
}

// ============================================================================
// 3.3 REFRESH PRIORITY AND CPU BLOCKING (Requirements 8.1-8.14)
// ============================================================================

/**
 * Calculates the estimated duration of an operation in ticks.
 */
export function calculateOperationDuration(
  operationType: "READ" | "WRITE" | "BURST_READ",
  burstLength: number = 1,
  timingConfig: { tRCD: number; CL: number; tRP: number; tWR: number }
): TickDuration {
  const baseTiming = timingConfig.tRCD + timingConfig.tRP;
  const operationTime = operationType === "WRITE"
    ? baseTiming + timingConfig.tWR + burstLength
    : baseTiming + timingConfig.CL + burstLength;
  return unsafeTickDuration(operationTime);
}

/**
 * Predicts if an operation would conflict with upcoming refresh.
 */
export function predictRefreshConflict(
  currentTick: Tick,
  operationDuration: TickDuration,
  nextRefreshTick: Tick
): boolean {
  return currentTick + operationDuration >= nextRefreshTick;
}

/**
 * Creates state update to block CPU for refresh.
 */
export function createCPUBlockState(): Partial<SimulationState> {
  return { cpuState: "STALLED" };
}

/**
 * Creates state update to resume CPU after refresh.
 */
export function createCPUResumeState(): Partial<SimulationState> {
  return { cpuState: "IDLE" };
}

/**
 * Determines if CPU should be blocked for upcoming refresh.
 */
export function shouldBlockCPUForRefresh(
  tick: Tick,
  refreshState: RefreshState,
  pendingRequest: SimulationState["pendingRequest"],
  timingConfig: SimulationState["timingConfig"]
): { shouldBlock: boolean; isRefreshDue: boolean } {
  const isRefreshDue = checkRefreshDue(tick, refreshState);
  if (isRefreshDue) {
    return { shouldBlock: true, isRefreshDue: true };
  }

  if (pendingRequest) {
    const operationType = pendingRequest.type === "READ" ? "READ" : "WRITE";
    const operationDuration = calculateOperationDuration(
      operationType,
      pendingRequest.burstLength,
      timingConfig
    );
    const wouldConflict = predictRefreshConflict(
      tick,
      operationDuration,
      unsafeTick(refreshState.nextRefreshTick)
    );
    if (wouldConflict) {
      return { shouldBlock: true, isRefreshDue: false };
    }
  }

  return { shouldBlock: false, isRefreshDue: false };
}

// ============================================================================
// 3.4 BURST REFRESH MODE (Requirements 5.1-5.4, 6.1-6.7)
// ============================================================================

/**
 * Initializes burst refresh state.
 */
export function initializeBurstRefresh(refreshState: RefreshState): RefreshState {
  return {
    ...refreshState,
    isRefreshing: true,
    refreshPhase: "REFRESHING",
    burstRowsCompleted: 0,
    burstTotalRows: TOTAL_ROWS,
    currentRefreshBank: 0,
    currentRefreshRow: 0,
  };
}

interface BurstRefreshStepResult extends RefreshOperationResult {
  isComplete: boolean;
}

/**
 * Processes one step of burst refresh.
 */
export function processBurstRefreshStep(
  memoryMatrix: MemoryCell[][][],
  refreshState: RefreshState
): BurstRefreshStepResult {
  const { memoryMatrix: newMatrix, refreshState: baseState } = executeRowRefresh(memoryMatrix, refreshState);
  const newBurstRowsCompleted = refreshState.burstRowsCompleted + 1;

  return {
    memoryMatrix: newMatrix,
    refreshState: { ...baseState, burstRowsCompleted: newBurstRowsCompleted },
    isComplete: newBurstRowsCompleted >= TOTAL_ROWS,
  };
}

/**
 * Completes burst refresh and schedules next burst.
 */
export function completeBurstRefresh(
  refreshState: RefreshState,
  currentTick: Tick,
  config: RefreshConfig
): RefreshState {
  return {
    ...refreshState,
    isRefreshing: false,
    refreshPhase: "IDLE",
    burstRowsCompleted: 0,
    nextRefreshTick: currentTick + config.burstPeriod,
    refreshTimer: config.burstPeriod,
  };
}

/**
 * Checks if burst refresh is in progress.
 */
export function isBurstRefreshInProgress(
  refreshState: RefreshState,
  config: RefreshConfig
): boolean {
  return (
    config.scheduleMethod === "BURST" &&
    refreshState.isRefreshing &&
    refreshState.burstRowsCompleted < refreshState.burstTotalRows
  );
}

// ============================================================================
// 3.5 DISTRIBUTED REFRESH MODE (Requirements 5.1-5.4, 7.1-7.12)
// ============================================================================

/**
 * Calculates the distributed refresh interval.
 */
export function calculateDistributedInterval(retentionTime: TickDuration): TickDuration {
  return unsafeTickDuration(Math.floor(retentionTime / TOTAL_ROWS));
}

/**
 * Initializes distributed refresh for a single row.
 */
export function initializeDistributedRefresh(refreshState: RefreshState): RefreshState {
  return { ...refreshState, isRefreshing: true, refreshPhase: "REFRESHING" };
}

/**
 * Processes one distributed refresh operation (single row).
 */
export function processDistributedRefresh(
  memoryMatrix: MemoryCell[][][],
  refreshState: RefreshState
): RefreshOperationResult {
  return executeRowRefresh(memoryMatrix, refreshState);
}

/**
 * Completes distributed refresh and schedules next refresh.
 */
export function completeDistributedRefresh(
  refreshState: RefreshState,
  currentTick: Tick,
  config: RefreshConfig
): RefreshState {
  return {
    ...refreshState,
    isRefreshing: false,
    refreshPhase: "IDLE",
    nextRefreshTick: currentTick + config.distributedInterval,
    refreshTimer: config.distributedInterval,
  };
}

/**
 * Tracks refresh delay when operation delays refresh.
 */
export function trackRefreshDelay(
  refreshState: RefreshState,
  delayTicks: TickDuration
): RefreshState {
  return {
    ...refreshState,
    delayedRefreshCount: refreshState.delayedRefreshCount + 1,
    maxDelayObserved: Math.max(refreshState.maxDelayObserved, delayTicks),
  };
}

// ============================================================================
// MAIN REFRESH PROCESSING FUNCTION
// ============================================================================

/**
 * Main function to process refresh logic each tick.
 */
export function processRefreshTick(
  state: SimulationState
): Partial<SimulationState> | null {
  const { tick, refreshState, timingConfig, pendingRequest } = state;
  const typedTick = unsafeTick(tick);

  const newRefreshTimer = updateRefreshTimer(refreshState, typedTick);
  const { shouldBlock, isRefreshDue } = shouldBlockCPUForRefresh(
    typedTick,
    refreshState,
    pendingRequest,
    timingConfig
  );

  if (refreshState.isRefreshing) {
    return processOngoingRefresh(state);
  }

  if (isRefreshDue) {
    return startRefresh(state);
  }

  if (shouldBlock && pendingRequest) {
    return {
      ...createCPUBlockState(),
      refreshState: { ...refreshState, refreshTimer: newRefreshTimer },
    };
  }

  if (newRefreshTimer !== refreshState.refreshTimer) {
    return { refreshState: { ...refreshState, refreshTimer: newRefreshTimer } };
  }

  return null;
}

/**
 * Starts a new refresh operation based on schedule method and trigger method.
 * Applies the appropriate signaling pattern (CBR, RAS-Only, or Hidden).
 *
 * Requirements: 10.1-10.14, 11.1-11.12
 */
function startRefresh(state: SimulationState): Partial<SimulationState> {
  const { refreshConfig, refreshState } = state;
  const newRefreshState = refreshConfig.scheduleMethod === "BURST"
    ? initializeBurstRefresh(refreshState)
    : initializeDistributedRefresh(refreshState);

  // Get signaling state based on trigger method
  const signalingState = getSignalingForTriggerMethod(
    refreshConfig.triggerMethod,
    unsafeBankIndex(newRefreshState.currentRefreshBank),
    unsafeRowIndex(newRefreshState.currentRefreshRow),
    true // isStarting
  );

  return buildRefreshStartStateWithSignaling(newRefreshState, refreshConfig.tRFC, signalingState);
}

/**
 * Gets the appropriate signaling state based on trigger method.
 * This determines the control signals and active components for refresh.
 *
 * Requirements: 10.5-10.6, 11.2-11.4, 12.4-12.5
 */
function getSignalingForTriggerMethod(
  triggerMethod: RefreshConfig["triggerMethod"],
  bank: BankIndex,
  row: RowIndex,
  isStarting: boolean
): RefreshSignalingState {
  switch (triggerMethod) {
    case "CBR":
      // CBR: CAS goes LOW first, then RAS (Requirements 11.2)
      return generateCBRSignaling(isStarting ? "CAS_LOW" : "RAS_LOW");

    case "RAS_ONLY":
      // RAS-Only: Controller supplies address, RAS LOW, CAS HIGH (Requirements 10.5-10.6)
      return generateRASOnlySignaling(isStarting ? "ADDRESS_SETUP" : "RAS_LOW", bank, row);

    case "HIDDEN":
      // Hidden: CAS stays LOW (data valid), RAS cycles (Requirements 12.4)
      return generateHiddenRefreshSignaling(isStarting ? "CAS_HOLD" : "RAS_CYCLE", bank, row);
  }
}

/**
 * Builds refresh start state with signaling-specific control signals.
 */
function buildRefreshStartStateWithSignaling(
  refreshState: RefreshState,
  tRFC: number,
  signalingState: RefreshSignalingState
): RefreshStartState {
  return {
    cpuState: "STALLED",
    isRefreshing: true,
    refreshState,
    fsmState: "REFRESH",
    controlSignals: signalingState.controlSignals,
    currentWaitTicks: tRFC,
    activeComponents: signalingState.activeComponents,
  };
}

/**
 * Processes ongoing refresh operation with trigger-method-specific signaling.
 */
function processOngoingRefresh(state: SimulationState): Partial<SimulationState> | null {
  if (state.currentWaitTicks > 0) {
    return null;
  }

  // Apply trigger-method-specific signaling during refresh execution
  const signalingState = getSignalingForTriggerMethod(
    state.refreshConfig.triggerMethod,
    unsafeBankIndex(state.refreshState.currentRefreshBank),
    unsafeRowIndex(state.refreshState.currentRefreshRow),
    false // not starting, in progress
  );

  const baseResult = state.refreshConfig.scheduleMethod === "BURST"
    ? processBurstRefreshTick(state)
    : processDistributedRefreshTick(state);

  // Merge signaling state with base result
  return {
    ...baseResult,
    controlSignals: signalingState.controlSignals,
    activeComponents: signalingState.activeComponents,
  };
}

/**
 * Processes one tick of burst refresh.
 */
function processBurstRefreshTick(state: SimulationState): Partial<SimulationState> {
  const { tick, refreshConfig, refreshState, memoryMatrix } = state;
  const typedTick = unsafeTick(tick);

  const { memoryMatrix: newMatrix, refreshState: newState, isComplete } =
    processBurstRefreshStep(memoryMatrix, refreshState);

  if (isComplete) {
    return buildRefreshCompletionState(newMatrix, completeBurstRefresh(newState, typedTick, refreshConfig));
  }

  return { memoryMatrix: newMatrix, refreshState: newState, currentWaitTicks: refreshConfig.tRFC };
}

/**
 * Processes one tick of distributed refresh.
 */
function processDistributedRefreshTick(state: SimulationState): Partial<SimulationState> {
  const { tick, refreshConfig, refreshState, memoryMatrix } = state;
  const typedTick = unsafeTick(tick);

  const { memoryMatrix: newMatrix, refreshState: newState } =
    processDistributedRefresh(memoryMatrix, refreshState);

  return buildRefreshCompletionState(newMatrix, completeDistributedRefresh(newState, typedTick, refreshConfig));
}
