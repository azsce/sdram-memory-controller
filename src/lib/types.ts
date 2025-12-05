// SDRAM Simulator Type Definitions

// FSM States
export type FSMState =
  | "IDLE"
  | "PRECHARGE"
  | "ACTIVE"
  | "READ"
  | "WRITE"
  | "BURST_READ"
  | "BURST_WRITE"
  | "REFRESH"
  | "HIDDEN_REFRESH";

// CPU States
export type CPUState = "IDLE" | "BUSY" | "STALLED" | "ERROR";

// Signal Levels
export type SignalLevel = 0 | 1 | "Z"; // 0=Low, 1=High, Z=High-Impedance

// Lifecycle Steps for debugging
export type ReadLifecycleStep =
  | "REQ_GEN"
  | "ADDR_LATCH"
  | "ROW_MUX"
  | "RAS_ASSERT"
  | "CELL_ACCESS"
  | "SENSE_AMP"
  | "COL_LOAD"
  | "CAS_ASSERT"
  | "DATA_LATCH"
  | "BUS_DRIVE";

export type WriteLifecycleStep =
  | "REQ_GEN"
  | "DATA_LATCH"
  | "RAS_ASSERT"
  | "WE_ASSERT"
  | "COL_GATE"
  | "OVERWRITE"
  | "CELL_CHARGE";

// Address decomposition
export interface DecomposedAddress {
  bank: number; // 2 bits (0-3)
  row: number; // 4 bits (0-15)
  column: number; // 4 bits (0-15)
  fullAddress: number; // 16-bit linear address (10 significant bits)
}

// Control Signals
export interface ControlSignals {
  RAS_N: SignalLevel; // Row Address Strobe (active low)
  CAS_N: SignalLevel; // Column Address Strobe (active low)
  WE_N: SignalLevel; // Write Enable (active low)
  CS_N: SignalLevel; // Chip Select (active low)
}

// Timing Configuration (in simulation ticks)
export interface TimingConfig {
  tCK: number; // Clock period (1 tick base)
  tRCD: number; // RAS to CAS Delay
  CL: number; // CAS Latency
  tRP: number; // Row Precharge Time
  tRFC: number; // Refresh Cycle Time
  tWR: number; // Write Recovery Time
}

// Memory Bank State
export interface BankState {
  id: number;
  activeRow: number | null; // Currently open row (null if precharged)
  isActive: boolean;
}

// Memory Cell
export interface MemoryCell {
  bank: number; // 0-3
  row: number; // 0-15
  column: number; // 0-15
  value: number; // 0-255 for 8-bit data
  charged: boolean; // Capacitor state
}

// Cache Line for write-through cache
export interface CacheLine {
  valid: boolean;
  dirty: boolean;
  tag: number;
  data: number[];
}

// Waveform Sample
export interface WaveformSample {
  tick: number;
  CLK: SignalLevel;
  RAS_N: SignalLevel;
  CAS_N: SignalLevel;
  WE_N: SignalLevel;
  CS_N: SignalLevel;
  ADDR: number;
  DATA: number;
  READY: SignalLevel;
  BUSY: SignalLevel;
}

// Operation Request
export interface MemoryRequest {
  type: "READ" | "WRITE";
  address: DecomposedAddress;
  data?: number; // For write operations
  burstLength: number;
}

// Refresh Mode Types
export type RefreshMode = "AUTO" | "HIDDEN" | "SELF";

// Hidden Refresh State
export interface HiddenRefreshState {
  isActive: boolean;
  cyclesRemaining: number;
  rowsRefreshed: number;
  priorReadDataValid: boolean;
  priorReadData: number | null;
}

// Simulation State
export interface SimulationState {
  // Time
  tick: number;
  clockFrequency: number; // MHz
  speed: number; // Multiplier (1x, 2x, 5x, 10x)

  // Playback
  isRunning: boolean;
  isPaused: boolean;

  // FSM
  fsmState: FSMState;
  previousFsmState: FSMState;

  // CPU
  cpuState: CPUState;

  // Control Signals
  controlSignals: ControlSignals;

  // Address
  currentAddress: DecomposedAddress | null;
  addressRegister: number;
  rowAddressLatch: number;
  columnAddressCounter: number;

  // Data
  dataInputRegister: number;
  dataOutputRegister: number;
  lastReadData: number | null;

  // Memory Banks
  banks: BankState[];

  // Memory Matrix (4 banks × 16 rows × 16 columns)
  memoryMatrix: MemoryCell[][][];

  // Refresh
  refreshCounter: number;
  refreshInterval: number; // In ticks
  isRefreshing: boolean;
  nextRefreshTick: number;
  refreshMode: RefreshMode;
  hiddenRefresh: HiddenRefreshState;
  refreshRowCounter: number; // Current row being refreshed
  totalRowsToRefresh: number; // Total rows needing refresh per cycle

  // Timing
  timingConfig: TimingConfig;
  currentWaitTicks: number;

  // Burst
  burstLength: number;
  burstCounter: number;

  // Request Queue
  pendingRequest: MemoryRequest | null;

  // Lifecycle Debugging
  currentLifecycleStep: ReadLifecycleStep | WriteLifecycleStep | null;
  completedLifecycleSteps: (ReadLifecycleStep | WriteLifecycleStep)[];

  // Waveform History
  waveformHistory: WaveformSample[];

  // Errors
  errors: SimulationError[];

  // Active Components (for highlighting)
  activeComponents: string[];
  activeWires: string[];
}

// Error Types
export interface SimulationError {
  type: "ROW_VIOLATION" | "REFRESH_COLLISION" | "TIMING_VIOLATION" | "INVALID_STATE";
  message: string;
  tick: number;
  component?: string;
}

// UI State
export interface UIState {
  theme: "light" | "dark";
  viewMode: "standard" | "circuit" | "waveform" | "debugger";
  showBottomPanel: boolean;
  bottomPanelHeight: number;
  leftPanelCollapsed: boolean;
  leftPanelWidth: number; // Added for resizable left panel
  zoomLevel: number;
  panOffset: { x: number; y: number };
  selectedComponent: string | null;
  highlightedSignal: string | null;
  transitionMode: "auto" | "manual" | "step-by-step";
  bottomPanelTab: "waveform" | "debug"; // Added bottom panel tabs
  isCtrlPressed: boolean; // Track Ctrl key state
}

export interface ComponentInfo {
  id: string;
  name: string;
  functionality: string;
  state: string;
}

// Component Props Types
export interface CircuitComponentProps {
  id: string;
  x: number;
  y: number;
  isActive: boolean;
  value?: number | string;
  onClick?: () => void;
  onHover?: () => void;
}

// Wire Animation
export interface WireAnimation {
  id: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  active: boolean;
  dataValue?: number;
  signalType: "address" | "control" | "data" | "clock";
}
