import { create } from "zustand";
import type {
  SimulationState,
  FSMState,
  DecomposedAddress,
  TimingConfig,
  SimulationError,
  WaveformSample,
  RefreshMode,
  HiddenRefreshState,
} from "@/src/lib/types";

const DEFAULT_TIMING: TimingConfig = {
  tCK: 1,
  tRCD: 2,
  CL: 2,
  tRP: 2,
  tRFC: 5,
  tWR: 2,
};

const createInitialMemoryMatrix = () => {
  const matrix: { row: number; column: number; value: number; charged: boolean }[][] = [];
  for (let r = 0; r < 32; r++) {
    matrix[r] = [];
    for (let c = 0; c < 32; c++) {
      const randomValues = crypto.getRandomValues(new Uint8Array(2));
      matrix[r][c] = {
        row: r,
        column: c,
        value: randomValues[0],
        charged: randomValues[1] > 127,
      };
    }
  }
  return matrix;
};

const initialHiddenRefresh: HiddenRefreshState = {
  isActive: false,
  cyclesRemaining: 0,
  rowsRefreshed: 0,
  priorReadDataValid: false,
  priorReadData: null,
};

const initialState: SimulationState = {
  tick: 0,
  clockFrequency: 100,
  speed: 1,
  isRunning: false,
  isPaused: true,
  fsmState: "IDLE",
  previousFsmState: "IDLE",
  cpuState: "IDLE",
  controlSignals: {
    RAS_N: 1,
    CAS_N: 1,
    WE_N: 1,
    CS_N: 1,
  },
  currentAddress: null,
  addressRegister: 0,
  rowAddressLatch: 0,
  columnAddressCounter: 0,
  dataInputRegister: 0,
  dataOutputRegister: 0,
  lastReadData: null,
  banks: [
    { id: 0, activeRow: null, isActive: false },
    { id: 1, activeRow: null, isActive: false },
    { id: 2, activeRow: null, isActive: false },
    { id: 3, activeRow: null, isActive: false },
  ],
  memoryMatrix: createInitialMemoryMatrix(),
  refreshCounter: 0,
  refreshInterval: 156,
  isRefreshing: false,
  nextRefreshTick: 156,
  refreshMode: "HIDDEN",
  hiddenRefresh: initialHiddenRefresh,
  refreshRowCounter: 0,
  totalRowsToRefresh: 8,
  timingConfig: DEFAULT_TIMING,
  currentWaitTicks: 0,
  burstLength: 4,
  burstCounter: 0,
  pendingRequest: null,
  currentLifecycleStep: null,
  completedLifecycleSteps: [],
  waveformHistory: [],
  errors: [],
  activeComponents: [],
  activeWires: [],
};

interface SimulationActions {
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
  readMemory: (row: number, col: number) => number;
  writeMemory: (row: number, col: number, value: number) => void;
  setRefreshMode: (mode: RefreshMode) => void;
  initiateHiddenRefresh: () => void;
  setTotalRowsToRefresh: (rows: number) => void;
}

export const useSimulationStore = create<SimulationState & SimulationActions>((set, get) => ({
  ...initialState,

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

    if (state.fsmState === "IDLE" && !state.pendingRequest) {
      if (state.tick >= state.nextRefreshTick) {
        if (state.refreshMode === "HIDDEN") {
          get().initiateHiddenRefresh();
          return;
        } else if (state.refreshMode === "AUTO") {
          get().advanceTick();
          return;
        }
      }
    }

    let iterations = 0;
    while (iterations < 100) {
      get().advanceTick();
      const newState = get();
      if (newState.fsmState !== initialFsmState || newState.currentLifecycleStep !== initialLifecycleStep) {
        break;
      }
      iterations++;
    }
  },

  reset: () => {
    set({
      ...initialState,
      memoryMatrix: createInitialMemoryMatrix(),
      hiddenRefresh: initialHiddenRefresh,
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
    const {
      fsmState,
      pendingRequest,
      banks,
      currentAddress,
      timingConfig,
      currentWaitTicks,
      isRefreshing,
      refreshMode,
    } = state;

    if (state.tick >= state.nextRefreshTick && fsmState === "IDLE" && refreshMode === "AUTO" && !pendingRequest) {
      set({
        fsmState: "REFRESH",
        isRefreshing: true,
        currentWaitTicks: timingConfig.tRFC,
        controlSignals: { RAS_N: 0, CAS_N: 0, WE_N: 1, CS_N: 0 },
        activeComponents: ["REFRESH_COUNTER", "ROW_DECODER", "MEMORY_ARRAY"],
      });
      return;
    }

    switch (fsmState) {
      case "IDLE":
        if (pendingRequest && !isRefreshing) {
          const bank = banks[pendingRequest.address.bank];
          if (bank.activeRow === pendingRequest.address.row) {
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
          } else if (bank.activeRow !== null) {
            set({
              fsmState: "PRECHARGE",
              currentWaitTicks: timingConfig.tRP,
              controlSignals: { RAS_N: 0, CAS_N: 1, WE_N: 0, CS_N: 0 },
              currentLifecycleStep: "REQ_GEN",
              activeComponents: ["ROW_DECODER", "SENSE_AMPS"],
            });
          } else {
            set({
              fsmState: "ACTIVE",
              currentWaitTicks: timingConfig.tRCD,
              controlSignals: { RAS_N: 0, CAS_N: 1, WE_N: 1, CS_N: 0 },
              currentLifecycleStep: "RAS_ASSERT",
              activeComponents: ["ADDRESS_REG", "ROW_MUX", "ROW_DECODER", "MEMORY_ARRAY"],
            });
          }
        }
        break;

      case "PRECHARGE":
        if (currentWaitTicks <= 0) {
          set({
            fsmState: "ACTIVE",
            currentWaitTicks: timingConfig.tRCD,
            controlSignals: { RAS_N: 0, CAS_N: 1, WE_N: 1, CS_N: 0 },
            currentLifecycleStep: "RAS_ASSERT",
            banks: banks.map((b, i) =>
              currentAddress && i === currentAddress.bank ? { ...b, activeRow: null, isActive: false } : b
            ),
            activeComponents: ["ROW_DECODER", "MEMORY_ARRAY"],
          });
        }
        break;

      case "ACTIVE":
        if (currentWaitTicks <= 0 && pendingRequest) {
          set({
            fsmState: pendingRequest.type === "READ" ? "READ" : "WRITE",
            currentWaitTicks: pendingRequest.type === "READ" ? timingConfig.CL : timingConfig.tWR,
            controlSignals: {
              RAS_N: 1,
              CAS_N: 0,
              WE_N: pendingRequest.type === "READ" ? 1 : 0,
              CS_N: 0,
            },
            banks: banks.map((b, i) =>
              currentAddress && i === currentAddress.bank ? { ...b, activeRow: currentAddress.row, isActive: true } : b
            ),
            currentLifecycleStep: "SENSE_AMP",
            activeComponents: ["SENSE_AMPS", "COLUMN_DECODER", "COLUMN_COUNTER"],
          });
        }
        break;

      case "READ":
        if (currentWaitTicks <= 0) {
          const { memoryMatrix, columnAddressCounter } = get();
          const row = currentAddress?.row ?? 0;
          const col = columnAddressCounter % 32;
          const data = memoryMatrix[row % 32]?.[col]?.value ?? 0;

          if (state.burstCounter < state.burstLength - 1) {
            set({
              burstCounter: state.burstCounter + 1,
              columnAddressCounter: columnAddressCounter + 1,
              dataOutputRegister: data,
              lastReadData: data,
              currentWaitTicks: 1,
              currentLifecycleStep: "DATA_LATCH",
              activeComponents: ["DATA_OUTPUT_REG", "SENSE_AMPS"],
            });
          } else {
            if (refreshMode === "HIDDEN" && state.tick >= state.nextRefreshTick) {
              set({
                fsmState: "HIDDEN_REFRESH",
                cpuState: "BUSY",
                burstCounter: 0,
                dataOutputRegister: data,
                lastReadData: data,
                pendingRequest: null,
                controlSignals: { RAS_N: 1, CAS_N: 0, WE_N: 1, CS_N: 0 },
                currentLifecycleStep: "BUS_DRIVE",
                completedLifecycleSteps: [],
                isRefreshing: true,
                hiddenRefresh: {
                  isActive: true,
                  cyclesRemaining: state.totalRowsToRefresh,
                  rowsRefreshed: 0,
                  priorReadDataValid: true,
                  priorReadData: data,
                },
                currentWaitTicks: 1,
                activeComponents: ["REFRESH_COUNTER", "SENSE_AMPS", "DATA_OUTPUT_REG"],
                activeWires: ["DATA_BUS"],
              });
            } else {
              set({
                fsmState: "IDLE",
                cpuState: "IDLE",
                burstCounter: 0,
                dataOutputRegister: data,
                lastReadData: data,
                pendingRequest: null,
                controlSignals: { RAS_N: 1, CAS_N: 1, WE_N: 1, CS_N: 1 },
                currentLifecycleStep: "BUS_DRIVE",
                completedLifecycleSteps: [],
                activeComponents: [],
                activeWires: [],
              });
            }
          }
        }
        break;

      case "WRITE":
        if (currentWaitTicks <= 0 && pendingRequest) {
          const row = currentAddress?.row ?? 0;
          const col = state.columnAddressCounter % 32;
          get().writeMemory(row % 32, col, pendingRequest.data ?? 0);

          if (state.burstCounter < state.burstLength - 1) {
            set({
              burstCounter: state.burstCounter + 1,
              columnAddressCounter: state.columnAddressCounter + 1,
              currentWaitTicks: 1,
              currentLifecycleStep: "CELL_CHARGE",
              activeComponents: ["DATA_INPUT_REG", "COLUMN_DECODER", "MEMORY_ARRAY"],
            });
          } else {
            if (refreshMode === "HIDDEN" && state.tick >= state.nextRefreshTick) {
              set({
                fsmState: "HIDDEN_REFRESH",
                cpuState: "BUSY",
                burstCounter: 0,
                pendingRequest: null,
                controlSignals: { RAS_N: 1, CAS_N: 0, WE_N: 1, CS_N: 0 },
                currentLifecycleStep: null,
                completedLifecycleSteps: [],
                isRefreshing: true,
                hiddenRefresh: {
                  isActive: true,
                  cyclesRemaining: state.totalRowsToRefresh,
                  rowsRefreshed: 0,
                  priorReadDataValid: false,
                  priorReadData: null,
                },
                currentWaitTicks: 1,
                activeComponents: ["REFRESH_COUNTER", "SENSE_AMPS", "MEMORY_ARRAY"],
                activeWires: [],
              });
            } else {
              set({
                fsmState: "IDLE",
                cpuState: "IDLE",
                burstCounter: 0,
                pendingRequest: null,
                controlSignals: { RAS_N: 1, CAS_N: 1, WE_N: 1, CS_N: 1 },
                currentLifecycleStep: null,
                completedLifecycleSteps: [],
                activeComponents: [],
                activeWires: [],
              });
            }
          }
        }
        break;

      case "HIDDEN_REFRESH":
        if (currentWaitTicks <= 0) {
          const { hiddenRefresh, refreshRowCounter, memoryMatrix } = state;

          if (hiddenRefresh.cyclesRemaining > 0) {
            const isRasLow = state.controlSignals.RAS_N === 0;

            if (!isRasLow) {
              const currentRow = refreshRowCounter % 32;
              const newMatrix = [...memoryMatrix];
              newMatrix[currentRow] = newMatrix[currentRow].map(cell => ({
                ...cell,
                charged: true,
              }));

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
          } else {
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
          }
        }
        break;

      case "REFRESH":
        if (currentWaitTicks <= 0) {
          set({
            fsmState: "IDLE",
            isRefreshing: false,
            refreshCounter: state.refreshCounter + 1,
            nextRefreshTick: state.tick + state.refreshInterval,
            controlSignals: { RAS_N: 1, CAS_N: 1, WE_N: 1, CS_N: 1 },
            activeComponents: [],
          });
        }
        break;
    }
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
      hiddenRefresh: initialHiddenRefresh,
    });
  },

  setAddress: address => {
    set({
      currentAddress: address,
      addressRegister: address.fullAddress,
    });
  },

  decomposeAddress: linearAddress => ({
    bank: (linearAddress >> 24) & 0x3,
    row: (linearAddress >> 12) & 0xfff,
    column: linearAddress & 0x3ff,
    fullAddress: linearAddress,
  }),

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

  readMemory: (row, col) => {
    const state = get();
    return state.memoryMatrix[row]?.[col]?.value ?? 0;
  },

  writeMemory: (row, col, value) => {
    set(state => {
      const newMatrix = [...state.memoryMatrix];
      if (newMatrix[row] && newMatrix[row][col]) {
        newMatrix[row] = [...newMatrix[row]];
        newMatrix[row][col] = { ...newMatrix[row][col], value, charged: true };
      }
      return { memoryMatrix: newMatrix };
    });
  },
}));
