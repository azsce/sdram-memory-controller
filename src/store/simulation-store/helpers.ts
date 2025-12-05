import type { SimulationState, ReadLifecycleStep, WriteLifecycleStep } from "@/src/lib/types";

export interface TransitionToHiddenRefreshOptions {
  priorReadDataValid: boolean;
  priorReadData: number | null;
  currentLifecycleStep: ReadLifecycleStep | WriteLifecycleStep | null;
  activeComponents: string[];
  activeWires: string[];
  dataOutputRegister?: number;
  lastReadData?: number;
}

export interface TransitionToIdleOptions {
  currentLifecycleStep: ReadLifecycleStep | WriteLifecycleStep | null;
  dataOutputRegister?: number;
  lastReadData?: number;
}

export const transitionToHiddenRefresh = (
  set: (partial: Partial<SimulationState>) => void,
  state: SimulationState,
  options: TransitionToHiddenRefreshOptions
) => {
  set({
    fsmState: "HIDDEN_REFRESH",
    cpuState: "BUSY",
    burstCounter: 0,
    pendingRequest: null,
    controlSignals: { RAS_N: 1, CAS_N: 0, WE_N: 1, CS_N: 0 },
    currentLifecycleStep: options.currentLifecycleStep,
    completedLifecycleSteps: [],
    isRefreshing: true,
    hiddenRefresh: {
      isActive: true,
      cyclesRemaining: state.totalRowsToRefresh,
      rowsRefreshed: 0,
      priorReadDataValid: options.priorReadDataValid,
      priorReadData: options.priorReadData,
    },
    currentWaitTicks: 1,
    activeComponents: options.activeComponents,
    activeWires: options.activeWires,
    ...(options.dataOutputRegister !== undefined && { dataOutputRegister: options.dataOutputRegister }),
    ...(options.lastReadData !== undefined && { lastReadData: options.lastReadData }),
  });
};

export const transitionToIdle = (
  set: (partial: Partial<SimulationState>) => void,
  options: TransitionToIdleOptions
) => {
  set({
    fsmState: "IDLE",
    cpuState: "IDLE",
    burstCounter: 0,
    pendingRequest: null,
    controlSignals: { RAS_N: 1, CAS_N: 1, WE_N: 1, CS_N: 1 },
    currentLifecycleStep: options.currentLifecycleStep,
    completedLifecycleSteps: [],
    activeComponents: [],
    activeWires: [],
    ...(options.dataOutputRegister !== undefined && { dataOutputRegister: options.dataOutputRegister }),
    ...(options.lastReadData !== undefined && { lastReadData: options.lastReadData }),
  });
};

export const handleRefreshInStepToNextEvent = (
  actions: { initiateHiddenRefresh: () => void; advanceTick: () => void },
  state: { refreshMode: string }
) => {
  if (state.refreshMode === "HIDDEN") {
    actions.initiateHiddenRefresh();
    return;
  }
  if (state.refreshMode === "AUTO") {
    actions.advanceTick();
  }
};

export const advanceUntilStateChange = (
  getState: () => SimulationState,
  advanceTick: () => void,
  initialFsmState: string,
  initialLifecycleStep: string | null
) => {
  const MAX_ITERATIONS = 100;

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    advanceTick();
    const newState = getState();
    const hasStateChanged =
      newState.fsmState !== initialFsmState || newState.currentLifecycleStep !== initialLifecycleStep;
    if (hasStateChanged) {
      break;
    }
  }
};

export const initiateAutoRefresh = (
  set: (partial: Partial<SimulationState>) => void,
  timingConfig: { tRFC: number }
) => {
  set({
    fsmState: "REFRESH",
    isRefreshing: true,
    currentWaitTicks: timingConfig.tRFC,
    controlSignals: { RAS_N: 0, CAS_N: 0, WE_N: 1, CS_N: 0 },
    activeComponents: ["REFRESH_COUNTER", "ROW_DECODER", "MEMORY_ARRAY"],
  });
};

export const dispatchStateHandler = (
  handlers: {
    handleIdleState: (state: SimulationState) => void;
    handlePrechargeState: (state: SimulationState) => void;
    handleActiveState: (state: SimulationState) => void;
    handleReadState: (state: SimulationState) => void;
    handleWriteState: (state: SimulationState) => void;
    handleHiddenRefreshState: (state: SimulationState) => void;
    handleRefreshState: (state: SimulationState) => void;
  },
  state: SimulationState,
  fsmState: string
) => {
  switch (fsmState) {
    case "IDLE":
      handlers.handleIdleState(state);
      break;
    case "PRECHARGE":
      handlers.handlePrechargeState(state);
      break;
    case "ACTIVE":
      handlers.handleActiveState(state);
      break;
    case "READ":
      handlers.handleReadState(state);
      break;
    case "WRITE":
      handlers.handleWriteState(state);
      break;
    case "HIDDEN_REFRESH":
      handlers.handleHiddenRefreshState(state);
      break;
    case "REFRESH":
      handlers.handleRefreshState(state);
      break;
  }
};

export const transitionToReadOrWrite = (
  set: (partial: Partial<SimulationState>) => void,
  pendingRequest: { type: string },
  timingConfig: { CL: number }
) => {
  set({
    fsmState: pendingRequest.type === "READ" ? "READ" : "WRITE",
    currentWaitTicks: timingConfig.CL,
    controlSignals: {
      RAS_N: 1,
      CAS_N: 0,
      WE_N: pendingRequest.type === "READ" ? 1 : 0,
      CS_N: 0,
    },
    currentLifecycleStep: "CAS_ASSERT",
    activeComponents: ["COLUMN_DECODER", "SENSE_AMPS", "DATA_OUTPUT_REG"],
  });
};

export const transitionToPrecharge = (
  set: (partial: Partial<SimulationState>) => void,
  timingConfig: { tRP: number }
) => {
  set({
    fsmState: "PRECHARGE",
    currentWaitTicks: timingConfig.tRP,
    controlSignals: { RAS_N: 0, CAS_N: 1, WE_N: 0, CS_N: 0 },
    currentLifecycleStep: "REQ_GEN",
    activeComponents: ["ROW_DECODER", "SENSE_AMPS"],
  });
};

export const transitionToActive = (
  set: (partial: Partial<SimulationState>) => void,
  timingConfig: { tRCD: number }
) => {
  set({
    fsmState: "ACTIVE",
    currentWaitTicks: timingConfig.tRCD,
    controlSignals: { RAS_N: 0, CAS_N: 1, WE_N: 1, CS_N: 0 },
    currentLifecycleStep: "RAS_ASSERT",
    activeComponents: ["ADDRESS_REG", "ROW_MUX", "ROW_DECODER", "MEMORY_ARRAY"],
  });
};

export const processHiddenRefreshCycle = (
  set: (partial: Partial<SimulationState>) => void,
  state: SimulationState,
  hiddenRefresh: SimulationState["hiddenRefresh"],
  refreshRowCounter: number,
  memoryMatrix: SimulationState["memoryMatrix"]
) => {
  const isRasLow = state.controlSignals.RAS_N === 0;

  if (!isRasLow) {
    const currentRow = refreshRowCounter % 32;
    const newMatrix = [...memoryMatrix];
    newMatrix[currentRow] = newMatrix[currentRow].map(cell => ({ ...cell, charged: true }));

    set({
      controlSignals: { RAS_N: 0, CAS_N: 0, WE_N: 1, CS_N: 0 },
      currentWaitTicks: 1,
      memoryMatrix: newMatrix,
      activeComponents: ["REFRESH_COUNTER", "ROW_DECODER", "MEMORY_ARRAY", "SENSE_AMPS"],
    });
  } else {
    set({
      controlSignals: { RAS_N: 1, CAS_N: 0, WE_N: 1, CS_N: 0 },
      currentWaitTicks: 1,
      refreshRowCounter: (refreshRowCounter + 1) % 4096,
      hiddenRefresh: {
        ...hiddenRefresh,
        cyclesRemaining: hiddenRefresh.cyclesRemaining - 1,
        rowsRefreshed: hiddenRefresh.rowsRefreshed + 1,
      },
      activeComponents: ["REFRESH_COUNTER", "SENSE_AMPS"],
    });
  }
};

export const completeHiddenRefresh = (set: (partial: Partial<SimulationState>) => void, state: SimulationState) => {
  set({
    fsmState: "IDLE",
    cpuState: "IDLE",
    isRefreshing: false,
    refreshCounter: state.refreshCounter + 1,
    nextRefreshTick: state.tick + state.refreshInterval,
    controlSignals: { RAS_N: 1, CAS_N: 1, WE_N: 1, CS_N: 1 },
    hiddenRefresh: {
      isActive: false,
      cyclesRemaining: 0,
      rowsRefreshed: 0,
      priorReadDataValid: false,
      priorReadData: null,
    },
    activeComponents: [],
    activeWires: [],
  });
};

export const transitionFromPrechargeToActive = (
  set: (partial: Partial<SimulationState>) => void,
  state: SimulationState
) => {
  set({
    fsmState: "ACTIVE",
    currentWaitTicks: state.timingConfig.tRCD,
    controlSignals: { RAS_N: 0, CAS_N: 1, WE_N: 1, CS_N: 0 },
    currentLifecycleStep: "RAS_ASSERT",
    banks: state.banks.map((b, i) =>
      state.currentAddress && i === state.currentAddress.bank ? { ...b, activeRow: null, isActive: false } : b
    ),
    activeComponents: ["ROW_DECODER", "MEMORY_ARRAY"],
  });
};

export const transitionFromActiveToReadOrWrite = (
  set: (partial: Partial<SimulationState>) => void,
  state: SimulationState
) => {
  if (!state.pendingRequest) return;

  set({
    fsmState: state.pendingRequest.type === "READ" ? "READ" : "WRITE",
    currentWaitTicks: state.pendingRequest.type === "READ" ? state.timingConfig.CL : state.timingConfig.tWR,
    controlSignals: {
      RAS_N: 1,
      CAS_N: 0,
      WE_N: state.pendingRequest.type === "READ" ? 1 : 0,
      CS_N: 0,
    },
    banks: state.banks.map((b, i) =>
      state.currentAddress && i === state.currentAddress.bank
        ? { ...b, activeRow: state.currentAddress.row, isActive: true }
        : b
    ),
    currentLifecycleStep: "SENSE_AMP",
    activeComponents: ["SENSE_AMPS", "COLUMN_DECODER", "COLUMN_COUNTER"],
  });
};

export const processBurstRead = (
  set: (partial: Partial<SimulationState>) => void,
  state: SimulationState,
  data: number
) => {
  set({
    burstCounter: state.burstCounter + 1,
    columnAddressCounter: state.columnAddressCounter + 1,
    dataOutputRegister: data,
    lastReadData: data,
    currentWaitTicks: 1,
    currentLifecycleStep: "DATA_LATCH",
    activeComponents: ["DATA_OUTPUT_REG", "SENSE_AMPS"],
  });
};

export const processBurstWrite = (set: (partial: Partial<SimulationState>) => void, state: SimulationState) => {
  set({
    burstCounter: state.burstCounter + 1,
    columnAddressCounter: state.columnAddressCounter + 1,
    currentWaitTicks: 1,
    currentLifecycleStep: "CELL_CHARGE",
    activeComponents: ["DATA_INPUT_REG", "COLUMN_DECODER", "MEMORY_ARRAY"],
  });
};

export const completeRefresh = (set: (partial: Partial<SimulationState>) => void, state: SimulationState) => {
  set({
    fsmState: "IDLE",
    isRefreshing: false,
    refreshCounter: state.refreshCounter + 1,
    nextRefreshTick: state.tick + state.refreshInterval,
    controlSignals: { RAS_N: 1, CAS_N: 1, WE_N: 1, CS_N: 1 },
    activeComponents: [],
  });
};

export const updateMemoryCell = (
  set: (partial: Partial<SimulationState> | ((state: SimulationState) => Partial<SimulationState>)) => void,
  row: number,
  col: number,
  value: number
) => {
  set(state => {
    const newMatrix = [...state.memoryMatrix];
    if (newMatrix[row] && newMatrix[row][col]) {
      newMatrix[row] = [...newMatrix[row]];
      newMatrix[row][col] = { ...newMatrix[row][col], value, charged: true };
    }
    return { memoryMatrix: newMatrix };
  });
};

export const readMemoryData = (state: SimulationState): number => {
  const { memoryMatrix, columnAddressCounter, currentAddress } = state;
  const row = currentAddress?.row ?? 0;
  const col = columnAddressCounter % 32;
  return memoryMatrix[row % 32]?.[col]?.value ?? 0;
};
