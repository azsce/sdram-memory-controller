import type {
  SimulationState,
  FSMState,
  DecomposedAddress,
  TimingConfig,
  SimulationError,
  WaveformSample,
  RefreshMode,
} from "@/src/lib/types";
import { INITIAL_HIDDEN_REFRESH } from "./constants";
import { createInitialMemoryMatrix, decomposeAddress } from "./utils";
import { initialState } from "./initial-state";
import type { StateHandlers } from "./state-handlers";
import {
  handleRefreshInStepToNextEvent,
  advanceUntilStateChange,
  initiateAutoRefresh,
  dispatchStateHandler,
} from "./helpers";

export interface SimulationActions extends StateHandlers {
  play: () => void;
  pause: () => void;
  step: () => void;
  stepToNextEvent: () => void;
  reset: () => void;
  setSpeed: (speed: number) => void;
  setClockFrequency: (freq: number) => void;
  setFSMState: (state: FSMState) => void;
  transitionFSM: () => void;
  forceState: (state: FSMState) => void;
  initiateRead: (address: DecomposedAddress) => void;
  initiateWrite: (address: DecomposedAddress, data: number) => void;
  cancelOperation: () => void;
  setAddress: (address: DecomposedAddress) => void;
  decomposeAddress: (linearAddress: number) => DecomposedAddress;
  setTimingConfig: (config: Partial<TimingConfig>) => void;
  setBurstLength: (length: number) => void;
  setRefreshInterval: (interval: number) => void;
  advanceTick: () => void;
  addError: (error: Omit<SimulationError, "tick">) => void;
  clearErrors: () => void;
  setActiveComponents: (components: string[]) => void;
  setActiveWires: (wires: string[]) => void;
  advanceLifecycle: () => void;
  readMemory: (bank: number, row: number, col: number) => number;
  writeMemory: (bank: number, row: number, col: number, value: number) => void;
  setRefreshMode: (mode: RefreshMode) => void;
  initiateHiddenRefresh: () => void;
  setTotalRowsToRefresh: (rows: number) => void;
}

export const createActions = (
  set: (partial: Partial<SimulationState> | ((state: SimulationState) => Partial<SimulationState>)) => void,
  get: () => SimulationState & SimulationActions
): Omit<SimulationActions, keyof StateHandlers> => ({
  play: () => {
    set({ isRunning: true, isPaused: false });
  },

  pause: () => {
    set({ isRunning: false, isPaused: true });
  },

  step: () => {
    get().advanceTick();
  },

  stepToNextEvent: () => {
    const state = get();
    const initialFsmState = state.fsmState;
    const initialLifecycleStep = state.currentLifecycleStep;

    const shouldHandleRefresh =
      state.fsmState === "IDLE" && !state.pendingRequest && state.tick >= state.nextRefreshTick;

    if (shouldHandleRefresh) {
      handleRefreshInStepToNextEvent(get(), state);
      return;
    }

    advanceUntilStateChange(get, get().advanceTick, initialFsmState, initialLifecycleStep);
  },

  reset: () => {
    set({
      ...initialState,
      memoryMatrix: createInitialMemoryMatrix(),
      hiddenRefresh: INITIAL_HIDDEN_REFRESH,
    });
  },

  setSpeed: speed => {
    set({ speed });
  },

  setClockFrequency: clockFrequency => {
    set({ clockFrequency });
  },

  setFSMState: fsmState => {
    set(state => ({
      previousFsmState: state.fsmState,
      fsmState,
    }));
  },

  setRefreshMode: refreshMode => {
    set({ refreshMode });
  },

  setTotalRowsToRefresh: totalRowsToRefresh => {
    set({ totalRowsToRefresh });
  },

  initiateHiddenRefresh: () => {
    const state = get();
    // Only block if we're in the middle of a read/write operation
    if (state.fsmState !== "IDLE" && state.fsmState !== "HIDDEN_REFRESH") {
      return;
    }

    set({
      fsmState: "HIDDEN_REFRESH",
      cpuState: "BUSY",
      isRefreshing: true,
      hiddenRefresh: {
        isActive: true,
        cyclesRemaining: state.totalRowsToRefresh,
        rowsRefreshed: 0,
        priorReadDataValid: state.lastReadData !== null,
        priorReadData: state.lastReadData,
      },
      controlSignals: { RAS_N: 1, CAS_N: 0, WE_N: 1, CS_N: 0 },
      currentWaitTicks: 1,
      activeComponents: ["REFRESH_COUNTER", "ROW_DECODER", "MEMORY_ARRAY", "SENSE_AMPS"],
    });
  },

  transitionFSM: () => {
    const state = get();
    const { fsmState, pendingRequest, refreshMode, timingConfig } = state;

    const shouldAutoRefresh =
      state.tick >= state.nextRefreshTick && fsmState === "IDLE" && refreshMode === "AUTO" && !pendingRequest;

    if (shouldAutoRefresh) {
      initiateAutoRefresh(set, timingConfig);
      return;
    }

    dispatchStateHandler(get(), state, fsmState);
  },

  forceState: fsmState => {
    set(state => ({
      previousFsmState: state.fsmState,
      fsmState,
      currentWaitTicks: 0,
    }));
  },

  initiateRead: address => {
    const state = get();
    if (state.isRefreshing) {
      get().addError({ type: "REFRESH_COLLISION", message: "Blocked by Refresh", component: "CPU" });
      set({ cpuState: "STALLED" });
      return;
    }

    set({
      pendingRequest: { type: "READ", address, burstLength: state.burstLength },
      currentAddress: address,
      addressRegister: address.fullAddress,
      columnAddressCounter: address.column,
      cpuState: "BUSY",
      currentLifecycleStep: "REQ_GEN",
      completedLifecycleSteps: [],
      activeComponents: ["CPU", "ADDRESS_REG"],
      activeWires: ["ADDRESS_BUS"],
    });
  },

  initiateWrite: (address, data) => {
    const state = get();
    if (state.isRefreshing) {
      get().addError({ type: "REFRESH_COLLISION", message: "Blocked by Refresh", component: "CPU" });
      set({ cpuState: "STALLED" });
      return;
    }

    set({
      pendingRequest: { type: "WRITE", address, data, burstLength: state.burstLength },
      currentAddress: address,
      addressRegister: address.fullAddress,
      columnAddressCounter: address.column,
      dataInputRegister: data,
      cpuState: "BUSY",
      currentLifecycleStep: "REQ_GEN",
      completedLifecycleSteps: [],
      activeComponents: ["CPU", "ADDRESS_REG", "DATA_INPUT_REG"],
      activeWires: ["ADDRESS_BUS", "DATA_BUS"],
    });
  },

  cancelOperation: () => {
    set({
      pendingRequest: null,
      cpuState: "IDLE",
      fsmState: "IDLE",
      currentLifecycleStep: null,
      completedLifecycleSteps: [],
      activeComponents: [],
      activeWires: [],
      isRefreshing: false,
      hiddenRefresh: INITIAL_HIDDEN_REFRESH,
    });
  },

  setAddress: address => {
    set({
      currentAddress: address,
      addressRegister: address.fullAddress,
    });
  },

  decomposeAddress,

  setTimingConfig: config => {
    set(state => ({
      timingConfig: { ...state.timingConfig, ...config },
    }));
  },

  setBurstLength: burstLength => {
    set({ burstLength });
  },

  setRefreshInterval: refreshInterval => {
    set(state => ({
      refreshInterval,
      nextRefreshTick: state.tick + refreshInterval,
    }));
  },

  advanceTick: () => {
    const state = get();
    const newTick = state.tick + 1;

    const sample: WaveformSample = {
      tick: newTick,
      CLK: (newTick % 2) as 0 | 1,
      RAS_N: state.controlSignals.RAS_N,
      CAS_N: state.controlSignals.CAS_N,
      WE_N: state.controlSignals.WE_N,
      CS_N: state.controlSignals.CS_N,
      ADDR: state.addressRegister,
      DATA: state.dataOutputRegister,
      READY: state.cpuState === "IDLE" ? 1 : 0,
      BUSY: state.cpuState === "BUSY" ? 1 : 0,
    };

    const waveformHistory = [...state.waveformHistory.slice(-500), sample];
    const currentWaitTicks = Math.max(0, state.currentWaitTicks - 1);

    set({
      tick: newTick,
      waveformHistory,
      currentWaitTicks,
    });

    get().transitionFSM();
  },

  addError: error => {
    set(state => ({
      errors: [...state.errors, { ...error, tick: state.tick }],
      cpuState: "ERROR",
    }));
  },

  clearErrors: () => {
    set({ errors: [] });
  },

  setActiveComponents: activeComponents => {
    set({ activeComponents });
  },

  setActiveWires: activeWires => {
    set({ activeWires });
  },

  advanceLifecycle: () => {
    const state = get();
    if (state.currentLifecycleStep) {
      set({
        completedLifecycleSteps: [...state.completedLifecycleSteps, state.currentLifecycleStep],
      });
    }
  },

  readMemory: (bank, row, col) => {
    const state = get();
    return state.memoryMatrix[bank]?.[row]?.[col]?.value ?? 0;
  },
});
