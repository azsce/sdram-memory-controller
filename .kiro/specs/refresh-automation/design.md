# Design Document: Refresh Automation

## Overview

This design document specifies the implementation of automated SDRAM refresh operations in the simulator. The system implements modern computer architecture (1990s onward) where the **Memory Controller** exclusively manages all refresh operations, and the **CPU** has zero knowledge of refresh timing, state, or counters.

The design supports three refresh trigger methods (RAS-Only, CAS-before-RAS, Hidden) and two scheduling methods (Burst, Distributed), providing six possible combinations for educational purposes.

**Critical Design Principle**: ALL refresh operations are managed automatically by the Memory Controller, regardless of trigger method. The trigger method only determines the **signaling pattern** used:
- **RAS-Only**: Controller supplies row address on address bus, RAS goes LOW
- **CBR**: Controller sends CAS-before-RAS sequence, chip uses internal counter
- **Hidden**: Controller extends READ cycle to perform refresh

The CPU NEVER participates in refresh decisions, timing, or triggering. It only experiences being stalled when the controller blocks requests for refresh.

**Timing Units**: All timing values in this design use **virtual clock ticks**, not real-world nanoseconds or microseconds. The simulator operates on a virtual clock where each tick represents one simulation step.

**Memory Architecture**: 4 banks × 16 rows × 16 columns = 1,024 cells (1 KB)
- Bank: 2 bits (0-3)
- Row: 4 bits (0-15)
- Column: 4 bits (0-15)
- Total: 10-bit addressing (0x000 to 0x3FF)

## Architecture

### Component Separation Principle

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              SYSTEM                                      │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────────────┐         ┌──────────────────────────────────────┐  │
│  │       CPU        │         │         MEMORY CONTROLLER            │  │
│  │                  │         │                                      │  │
│  │  - Issues R/W    │ Request │  - Receives CPU requests             │  │
│  │  - Processes     │────────►│  - Manages ALL refresh logic         │  │
│  │    data          │         │  - Maintains refresh counters        │  │
│  │  - Manages own   │◄────────│  - Blocks requests when needed       │  │
│  │    registers     │ Response│  - Generates DRAM signals            │  │
│  │                  │         │  - Handles timing/arbitration        │  │
│  │  NO REFRESH      │  Stall  │                                      │  │
│  │  KNOWLEDGE       │◄────────│  - Sets CPU_State to STALLED         │  │
│  └──────────────────┘         └──────────────────────────────────────┘  │
│                                           │                              │
│                                           │ Signals (RAS, CAS, WE)       │
│                                           ▼                              │
│                               ┌──────────────────────────────────────┐  │
│                               │           DRAM BANKS                 │  │
│                               │  ┌────┐ ┌────┐ ┌────┐ ┌────┐        │  │
│                               │  │ B0 │ │ B1 │ │ B2 │ │ B3 │        │  │
│                               │  │16×16│ │16×16│ │16×16│ │16×16│        │  │
│                               │  └────┘ └────┘ └────┘ └────┘        │  │
│                               └──────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### High-Level Data Flow

```mermaid
sequenceDiagram
    participant CPU
    participant Controller as Memory Controller
    participant DRAM

    Note over Controller: Refresh timer running internally
    
    CPU->>Controller: Read Request (address)
    Controller->>Controller: Check: Will refresh conflict?
    
    alt No Conflict
        Controller->>DRAM: Execute Read
        DRAM-->>Controller: Data
        Controller-->>CPU: Data Response
    else Refresh Due Soon
        Controller-->>CPU: STALL (no reason given)
        Controller->>DRAM: Execute Refresh
        DRAM-->>Controller: Refresh Complete
        Controller->>DRAM: Execute Read
        DRAM-->>Controller: Data
        Controller-->>CPU: Data Response
    end
```

## Components and Interfaces

### 1. Refresh Configuration Types

```typescript
// Trigger method determines the SIGNALING PATTERN used for refresh
// ALL methods are managed automatically by the Memory Controller
// The CPU NEVER participates in refresh decisions regardless of trigger method
type RefreshTriggerMethod = "RAS_ONLY" | "CBR" | "HIDDEN";

// Schedule method determines WHEN refreshes occur
type RefreshScheduleMethod = "BURST" | "DISTRIBUTED";

interface RefreshConfig {
  triggerMethod: RefreshTriggerMethod;
  scheduleMethod: RefreshScheduleMethod;
  
  // Timing parameters (all in virtual clock ticks)
  burstPeriod: number;           // Ticks before burst refresh (for BURST)
  distributedInterval: number;   // Ticks between row refreshes (for DISTRIBUTED)
  retentionTime: number;         // Max ticks before data loss
  tRFC: number;                  // Refresh cycle time in ticks
}

// Default configuration (all values in virtual clock ticks)
const DEFAULT_REFRESH_CONFIG: RefreshConfig = {
  triggerMethod: "CBR",
  scheduleMethod: "DISTRIBUTED",
  burstPeriod: 6400,             // Ticks before burst refresh
  distributedInterval: 100,      // Ticks between row refreshes (retentionTime / 64)
  retentionTime: 6400,           // Max ticks before data loss
  tRFC: 6,                       // Refresh cycle time in ticks
};
```

### 2. Refresh State Interface

```typescript
interface RefreshState {
  // Current state
  isRefreshing: boolean;
  refreshPhase: "IDLE" | "PRECHARGE" | "REFRESHING" | "COMPLETING";
  
  // Counters (managed by Memory Controller, invisible to CPU)
  currentRefreshBank: number;    // 0-3
  currentRefreshRow: number;     // 0-15
  
  // For Hidden refresh: per-bank counters
  hiddenRefreshCounters: [number, number, number, number];
  refreshDebtPerBank: [number, number, number, number];
  
  // Timing
  nextRefreshTick: number;
  refreshTimer: number;
  
  // Statistics (for educational display)
  totalRefreshesCompleted: number;
  delayedRefreshCount: number;
  maxDelayObserved: number;
  
  // Burst refresh progress
  burstRowsCompleted: number;
  burstTotalRows: number;        // 64 for full refresh (4 banks × 16 rows)
}
```

### 3. CPU State Interface (No Refresh Knowledge)

```typescript
interface CPUState {
  // CPU only knows these states - no refresh visibility
  state: "IDLE" | "REQUESTING" | "WAITING" | "STALLED" | "PROCESSING";
  
  // Registers (R0-R7 for burst reads)
  registers: [number, number, number, number, number, number, number, number];
  
  // Current operation
  pendingOperation: {
    type: "READ" | "WRITE" | "BURST_READ" | null;
    address: number;
    burstLength?: number;
  } | null;
  
  // Data registers
  dataOutputRegister: number;
  lastReadData: number | null;
}
```

### 4. Memory Controller Interface

```typescript
interface MemoryControllerState {
  // Refresh management (encapsulated)
  refreshConfig: RefreshConfig;
  refreshState: RefreshState;
  
  // Request arbitration
  pendingCPURequest: CPURequest | null;
  isBlockingForRefresh: boolean;
  
  // Prediction
  predictedOperationDuration: number;
  refreshConflictDetected: boolean;
}

interface CPURequest {
  type: "READ" | "WRITE" | "BURST_READ";
  address: number;
  data?: number;
  burstLength?: number;
  requestTick: number;
}
```

## Data Models

### Memory Matrix (Existing)

```typescript
// 3D array: memoryMatrix[bank][row][column]
interface MemoryCell {
  value: number;      // 0-255
  charged: boolean;   // Capacitor state
}

type MemoryMatrix = MemoryCell[][][];  // [4][16][16]
```

### Refresh Counter Model

```typescript
// Sequential refresh pattern for RAS-Only and CBR
interface SequentialRefreshCounter {
  bank: number;   // 0-3
  row: number;    // 0-15
  
  increment(): void {
    this.row++;
    if (this.row >= 16) {
      this.row = 0;
      this.bank++;
      if (this.bank >= 4) {
        this.bank = 0;
      }
    }
  }
}

// Per-bank counters for Hidden refresh
interface HiddenRefreshCounters {
  counters: [number, number, number, number];  // Row counter per bank
  debt: [number, number, number, number];      // Refresh debt per bank
  
  incrementBank(bank: number): void {
    this.counters[bank]++;
    if (this.counters[bank] >= 16) {
      this.counters[bank] = 0;
    }
  }
  
  addDebt(bank: number): void {
    this.debt[bank]++;
  }
}
```

### Timing Calculation Model

```typescript
interface TimingCalculations {
  // Slack time = interval - tRFC
  slackTime: number;
  
  // Refresh overhead percentage
  refreshOverhead: number;  // (tRFC / interval) * 100
  
  // Max burst reads that fit in slack
  maxBurstReadsInSlack: number;
  
  // Safety margin in ticks
  safetyMargin: number;
}

function calculateTimings(config: RefreshConfig): TimingCalculations {
  const slackTime = config.distributedInterval - config.tRFC;
  const refreshOverhead = (config.tRFC / config.distributedInterval) * 100;
  const maxBurstDuration = 8; // ~8 ticks for max burst read (8 columns)
  const maxBurstReadsInSlack = Math.floor(slackTime / maxBurstDuration);
  const safetyMargin = slackTime - maxBurstDuration;
  
  return { slackTime, refreshOverhead, maxBurstReadsInSlack, safetyMargin };
}
```

## Component Design

### 1. Refresh Configuration Dialog

**Location**: `src/components/panels/header-panel/refresh-config-dialog.tsx`

```typescript
interface RefreshConfigDialogProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig: RefreshConfig;
  onSave: (config: RefreshConfig) => void;
  isSimulationRunning: boolean;  // tick > 0
}
```

**UI Structure**:
```
┌─────────────────────────────────────────────────────────┐
│  Refresh Configuration                              [X] │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Trigger Method                                         │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐                   │
│  │RAS-Only │ │   CBR   │ │ Hidden  │                   │
│  └─────────┘ └─────────┘ └─────────┘                   │
│  ℹ️ [Method description based on selection]             │
│                                                         │
│  Schedule Method                                        │
│  ┌─────────┐ ┌─────────────┐                           │
│  │  Burst  │ │ Distributed │                           │
│  └─────────┘ └─────────────┘                           │
│                                                         │
│  Timing Parameters (all in virtual clock ticks)         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ Refresh Interval: [____100_______] ticks        │   │
│  │ Retention Time:   [____6400______] ticks        │   │
│  │ tRFC:             [____6_________] ticks        │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  Calculated Values                                      │
│  • Slack time: 94 ticks (94% of interval)              │
│  • Refresh overhead: 6%                                 │
│  • Max burst reads in slack: 11                         │
│  • Safety margin: 86 ticks                              │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ ℹ️ Delaying refresh by one operation (~8 ticks)  │   │
│  │    is only 8% of the interval                    │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│              [Cancel]              [Save]               │
└─────────────────────────────────────────────────────────┘
```

### 2. Header Panel Refresh Config Button

**Location**: `src/components/panels/header-panel/toolbar-actions.tsx`

```typescript
interface RefreshConfigButtonProps {
  tick: number;
  onClick: () => void;
}

// Button is enabled only when tick === 0
// Shows tooltip "Reset simulation to change refresh configuration" when disabled
```

### 3. CPU Block Updates

**Location**: `src/components/circuit/blocks/cpu-block/`

**Changes**:
- Remove all refresh-related imports and logic
- Add 8 data registers display (R0-R7)
- Add register clearing animation on read start
- Add data arrival animation on read complete
- Show STALLED state without knowing reason

```typescript
interface CPUBlockProps {
  cpuState: CPUState;
  registers: number[];
  isStalled: boolean;  // From controller, no reason given
  currentOperation: "READ" | "WRITE" | "BURST_READ" | null;
  burstProgress?: { current: number; total: number };
}
```

**Register Display**:
```
┌─────────────────────────────────────────┐
│  CPU Registers                          │
├─────────────────────────────────────────┤
│  R0: 0x42   R1: 0x--   R2: 0x--   R3: 0x-- │
│  R4: 0x--   R5: 0x--   R6: 0x--   R7: 0x-- │
└─────────────────────────────────────────┘
```

### 4. Controller Block Updates

**Location**: `src/components/circuit/blocks/controller-block/`

**Changes**:
- Add refresh state management display
- Show refresh counter (internal, for visualization)
- Display refresh status and progress
- Show blocking indicator when refresh priority active

```typescript
interface ControllerBlockProps {
  refreshState: RefreshState;
  refreshConfig: RefreshConfig;
  isBlockingCPU: boolean;
  currentRefreshBank: number;
  currentRefreshRow: number;
}
```

### 5. Memory Block Updates

**Location**: `src/components/circuit/blocks/memory-block/`

**Changes**:
- Update RefreshingBadge to show bank/row info
- Highlight current refresh row in displayed bank
- Show "Refreshing Bank X, Row Y" when different bank displayed
- Add burst refresh progress indicator

### 6. Left Panel Simplification

**Location**: `src/components/panels/left-panel/`

**Removals**:
- `refresh-control-section.tsx` - Remove entirely
- `refresh-control/` folder - Remove entirely
  - `hidden-refresh-info.tsx`
  - `hidden-refresh-progress.tsx`
  - `manual-refresh-trigger.tsx`
  - `refresh-mode-selector.tsx`
  - `refresh-status-display.tsx`

**Updates**:
- `operations-section.tsx` - Add Burst Read button and burst length selector
- Update layout to fill space from removed refresh controls

### 7. Burst Read UI Component

**Location**: `src/components/panels/left-panel/burst-read-section.tsx`

```typescript
interface BurstReadSectionProps {
  selectedColumn: number;
  maxBurstLength: number;  // Calculated based on column
  currentBurstLength: number;
  onBurstLengthChange: (length: number) => void;
  onBurstRead: () => void;
  isDisabled: boolean;
}

// Max burst length calculation
function getMaxBurstLength(column: number): number {
  const remainingColumns = 16 - column;
  if (remainingColumns <= 1) return 0;  // N/A
  if (remainingColumns <= 2) return 2;
  if (remainingColumns <= 4) return 4;
  return 8;
}
```

## State Management

### Store Structure Updates

**Location**: `src/store/simulation-store/`

```typescript
interface SimulationState {
  // Existing fields...
  
  // NEW: Refresh configuration (controller-managed)
  refreshConfig: RefreshConfig;
  refreshState: RefreshState;
  
  // NEW: CPU registers for burst read
  cpuRegisters: [number, number, number, number, number, number, number, number];
  
  // REMOVED: Manual refresh controls
  // - refreshMode (replaced by refreshConfig.triggerMethod)
  // - totalRowsToRefresh (replaced by automatic calculation)
  // - Manual trigger actions
}
```

### New Actions

```typescript
interface RefreshActions {
  // Configuration (only when tick === 0)
  setRefreshConfig: (config: RefreshConfig) => void;
  
  // Internal controller actions (not exposed to CPU)
  // ALL refresh is managed automatically by the Memory Controller
  _checkRefreshDue: () => boolean;
  _executeRefresh: () => void;
  _predictRefreshConflict: (operationDuration: number) => boolean;
  _blockCPUForRefresh: () => void;
  _resumeCPUAfterRefresh: () => void;
  
  // Burst read
  initiateBurstRead: (address: number, length: number) => void;
  
  // Register management
  clearCPURegisters: () => void;
  updateCPURegister: (index: number, value: number) => void;
}

// NOTE: There is NO external trigger action. ALL refresh methods (RAS-Only, CBR, Hidden)
// are managed automatically by the Memory Controller. The "trigger method" only determines
// the SIGNALING PATTERN used, not WHO initiates the refresh.
```

### Refresh Logic Flow

```typescript
// Called every tick by the simulation loop
function processRefreshLogic(state: SimulationState): SimulationState {
  const { refreshConfig, refreshState, tick } = state;
  
  // 1. Check if refresh is due
  if (tick >= refreshState.nextRefreshTick) {
    // 2. Check for pending CPU operation
    if (state.pendingCPURequest) {
      // 3. Predict if operation would conflict
      const operationDuration = calculateOperationDuration(state.pendingCPURequest);
      if (wouldConflictWithRefresh(tick, operationDuration, refreshState.nextRefreshTick)) {
        // 4. Block CPU and execute refresh first
        return {
          ...state,
          cpuState: { ...state.cpuState, state: "STALLED" },
          refreshState: { ...refreshState, isRefreshing: true },
        };
      }
    }
    
    // 5. Execute refresh
    return executeRefresh(state);
  }
  
  return state;
}
```

## Error Handling

### Validation Errors

```typescript
interface RefreshConfigValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

function validateRefreshConfig(config: RefreshConfig): RefreshConfigValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Burst period validation
  if (config.scheduleMethod === "BURST") {
    const minPeriod = 64 * config.tRFC;  // 64 rows × tRFC
    if (config.burstPeriod < minPeriod) {
      errors.push(`Period too short for burst refresh (min: ${minPeriod})`);
    }
  }
  
  // Distributed interval validation
  if (config.scheduleMethod === "DISTRIBUTED") {
    const maxInterval = config.retentionTime / 64;
    if (config.distributedInterval > maxInterval) {
      errors.push(`Interval too long - rows may lose data (max: ${maxInterval})`);
    }
    if (config.distributedInterval < config.tRFC) {
      errors.push(`Interval shorter than refresh cycle time`);
    }
  }
  
  // Safety margin warning
  const slackTime = config.distributedInterval - config.tRFC;
  if (slackTime < 100) {
    warnings.push(`Low safety margin - operations may be frequently blocked`);
  }
  
  return { isValid: errors.length === 0, errors, warnings };
}
```

### Refresh Deadline Monitoring

```typescript
function checkRefreshDeadline(state: SimulationState): void {
  const { tick, refreshState } = state;
  
  if (tick > refreshState.nextRefreshTick + refreshState.refreshConfig.tRFC) {
    // Critical error - deadline missed
    logger.error("CRITICAL: Refresh deadline missed!", {
      currentTick: tick,
      expectedRefreshTick: refreshState.nextRefreshTick,
      delay: tick - refreshState.nextRefreshTick,
    });
  }
}
```

## Testing Strategy

### Unit Tests

1. **Refresh Configuration Validation**
   - Test all validation rules
   - Test edge cases for timing parameters
   - Test error message generation

2. **Refresh Counter Logic**
   - Test sequential counter increment (bank/row wrap)
   - Test per-bank counters for Hidden refresh
   - Test refresh debt tracking

3. **Timing Calculations**
   - Test slack time calculation
   - Test refresh overhead percentage
   - Test safety margin calculation

4. **CPU Register Management**
   - Test register clearing on read start
   - Test register update on read complete
   - Test burst read register population

### Integration Tests

1. **Refresh Priority**
   - Test that refresh blocks CPU operations
   - Test that operations complete before refresh when possible
   - Test preemptive blocking for long operations

2. **Configuration Dialog**
   - Test dialog opens only when tick === 0
   - Test configuration persistence across reset
   - Test validation prevents invalid saves

3. **Trigger Methods**
   - Test RAS-Only external trigger
   - Test CBR automatic trigger
   - Test Hidden refresh during reads

### Visual Tests

1. **Animation Flow**
   - Test data bus animation direction
   - Test register highlight animation
   - Test refresh row highlighting

2. **State Indicators**
   - Test STALLED indicator on CPU
   - Test REFRESHING badge on memory
   - Test progress indicators

## Implementation Notes

### Performance Considerations

- Use bitwise operations for counter wrapping: `(row + 1) & 0xF` instead of `% 16`
- Minimize state updates during refresh to reduce re-renders
- Use memoization for timing calculations

### Animation Timing (in milliseconds for UI rendering)

- Register clear animation: 200ms fade out
- Data arrival animation: 300ms highlight
- Refresh row highlight: 500ms pulse
- Data bus flow animation: 100ms per data packet

Note: These are UI animation durations, not simulation ticks.

### Accessibility

- All buttons have aria-labels
- Color indicators have text alternatives
- Animations respect `prefers-reduced-motion`

## File Structure

```
src/
├── components/
│   ├── panels/
│   │   ├── header-panel/
│   │   │   ├── refresh-config-dialog.tsx    # NEW
│   │   │   ├── refresh-config-button.tsx    # NEW
│   │   │   └── toolbar-actions.tsx          # UPDATED
│   │   └── left-panel/
│   │       ├── burst-read-section.tsx       # NEW
│   │       ├── operations-section.tsx       # UPDATED
│   │       └── index.tsx                    # UPDATED (remove refresh controls)
│   └── circuit/
│       └── blocks/
│           ├── cpu-block/
│           │   ├── cpu-registers.tsx        # NEW
│           │   └── cpu-block.tsx            # UPDATED
│           ├── controller-block/
│           │   └── refresh-status.tsx       # NEW
│           └── memory-block/
│               └── refreshing-badge.tsx     # UPDATED
├── store/
│   └── simulation-store/
│       ├── refresh-config.ts                # NEW
│       ├── refresh-logic.ts                 # NEW
│       ├── actions.ts                       # UPDATED
│       └── helpers.ts                       # UPDATED
└── lib/
    └── types.ts                             # UPDATED
```

## Migration Path

### Phase 1: Core Refactoring
1. Add new type definitions
2. Create refresh configuration store
3. Implement CBR + Distributed (default)

### Phase 2: UI Updates
1. Add configuration dialog
2. Update header panel with config button
3. Remove left panel refresh controls
4. Add CPU registers display

### Phase 3: Additional Trigger Methods (All Controller-Managed)
1. Implement RAS-Only signaling pattern (controller supplies row address)
2. Implement Hidden refresh signaling pattern (piggyback on reads)
3. Add trigger-specific visualization elements (all automatic, no manual triggers)

### Phase 4: Burst Read
1. Add burst read operation
2. Implement row boundary constraints
3. Add data bus animation
