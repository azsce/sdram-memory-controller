# Current Refresh Implementation Report

## Overview

The SDRAM simulator currently implements three refresh modes: AUTO, HIDDEN, and SELF. This report focuses on the HIDDEN refresh implementation, which is the most complex and feature-rich mode.

**Note**: This report has been updated to reflect the memory-size-refactor implementation, which changed the memory architecture from a 32×32 2D array to a 4 banks × 16 rows × 16 columns 3D array (1 KB total).

## Refresh Modes

### 1. AUTO Refresh
- Standard refresh mode where the controller explicitly refreshes memory
- Uses RAS and CAS signals together (RAS_N=0, CAS_N=0)
- Blocks all operations during refresh
- Timing controlled by `tRFC` parameter

### 2. HIDDEN Refresh (CAS-before-RAS)
- Advanced refresh mode that can preserve read data
- Uses CAS-before-RAS signaling pattern
- Allows burst refresh of multiple rows
- Can maintain prior read data validity during refresh

### 3. SELF Refresh
- Currently defined but not fully implemented
- Intended for low-power states

## Hidden Refresh Architecture

### State Management

**FSM State**: `HIDDEN_REFRESH`
- Dedicated FSM state for hidden refresh operations
- CPU state set to `BUSY` during refresh
- `isRefreshing` flag set to true

**Hidden Refresh State Object** (`HiddenRefreshState`):
```typescript
interface HiddenRefreshState {
  isActive: boolean;              // Whether hidden refresh is currently running
  cyclesRemaining: number;        // Rows left to refresh in current burst
  rowsRefreshed: number;          // Rows completed in current burst
  priorReadDataValid: boolean;    // Whether prior read data is preserved
  priorReadData: number | null;   // The preserved read data value
}
```

### Control Flow

#### Initiation
Hidden refresh can be triggered in two ways:

1. **Manual Trigger** (User-initiated):
   - Button in left panel when in IDLE state
   - Directly calls `initiateHiddenRefresh()` action

2. **Automatic Trigger** (After operations):
   - After READ completion: `handleReadComplete()` checks if refresh is due
   - After WRITE completion: `handleWriteComplete()` checks if refresh is due
   - Condition: `refreshMode === "HIDDEN" && tick >= nextRefreshTick`

#### Execution Cycle

The refresh operates in a two-phase cycle per row:

**Phase 1: RAS Low (Row Activation)**
- Control signals: `RAS_N=0, CAS_N=0, WE_N=1, CS_N=0`
- Activates row decoder and sense amplifiers
- Refreshes the current row by recharging cells
- Updates memory matrix to mark cells as charged
- Active components: `REFRESH_COUNTER`, `ROW_DECODER`, `MEMORY_ARRAY`, `SENSE_AMPS`

**Phase 2: RAS High (Row Deactivation)**
- Control signals: `RAS_N=1, CAS_N=0, WE_N=1, CS_N=0`
- Increments refresh row counter: `(refreshRowCounter + 1) % 4096`
- Decrements cycles remaining
- Increments rows refreshed counter
- Active components: `REFRESH_COUNTER`, `SENSE_AMPS`

#### Completion
When `cyclesRemaining` reaches 0:
- Transitions to IDLE state
- Clears `isRefreshing` flag
- Increments global `refreshCounter`
- Calculates next refresh tick: `tick + refreshInterval`
- Resets hidden refresh state to defaults

### Configuration Parameters

**User-Configurable**:
- `totalRowsToRefresh`: Number of rows to refresh per burst (1-16)
  - Controlled via slider in left panel
  - Default: varies based on initial state
  - **Changed**: Max reduced from 32 to 16 to match new architecture

**System-Managed**:
- `refreshInterval`: Ticks between refresh cycles
- `nextRefreshTick`: Absolute tick when next refresh is due
- `refreshRowCounter`: Current row index (0-15)
  - **Changed**: Range reduced from 0-4095 to 0-15
- `refreshCounter`: Total number of refresh cycles completed

### Data Preservation

**Prior Read Data Handling**:
When transitioning from READ to HIDDEN_REFRESH:
- `priorReadDataValid` set to true
- `priorReadData` stores the last read value
- `dataOutputRegister` maintains the value
- `lastReadData` preserved
- Lifecycle step set to `BUS_DRIVE`
- Active wires include `DATA_BUS`

When transitioning from WRITE to HIDDEN_REFRESH:
- `priorReadDataValid` set to false
- `priorReadData` set to null
- No data preservation needed

## UI Components

### Left Panel Controls

**Location**: `src/components/panels/left-panel/refresh-control-section.tsx`

**Components**:

1. **RefreshModeSelector**
   - Three-button toggle: AUTO / HIDDEN / SELF
   - HIDDEN mode highlighted in purple
   - Changes `refreshMode` state

2. **RefreshStatusDisplay**
   - Shows current status: IDLE / HIDDEN / AUTO
   - Purple badge when refreshing
   - Gray badge when idle

3. **HiddenRefreshInfo** (shown when mode=HIDDEN)
   - Burst Rows slider (1-16) **Changed**: Max reduced from 32 to 16
   - Next Refresh countdown/PENDING indicator
   - Refresh cycle counter

4. **HiddenRefreshProgress** (shown during active refresh)
   - Purple-themed progress panel
   - Animated spinning refresh icon
   - Progress bar showing rows completed
   - Row counter display
   - Prior data valid indicator (if applicable)

5. **ManualRefreshTrigger** (shown when IDLE and mode=HIDDEN)
   - Purple button to manually trigger refresh
   - Only visible when not currently refreshing

### Debugger View

**Location**: `src/components/circuit/debugger-view/hidden-refresh-panel.tsx`

**Features**:
- Dedicated panel for hidden refresh visualization
- Shows refresh lifecycle steps
- Progress tracking with percentage
- Step-by-step breakdown:
  1. CAS Hold Low
  2. RAS Cycle
  3. Row Refresh
  4. RAS High
  5. Next Row

**Step Visualization**:
- Completed steps: Green checkmark, faded
- Current step: Pulsing purple dot, highlighted background
- Pending steps: Gray circle, normal opacity
- Each step shows: index, label, code, component

### Circuit View

**Location**: `src/components/circuit/blocks/memory-block/`

**Visual Indicators**:

1. **RefreshingBadge**
   - Purple "REFRESHING" badge at top of memory block
   - Only visible during hidden refresh

2. **Row Decoder Highlighting**
   - Shows current refresh row in purple
   - Different from normal active row (orange)

3. **Memory Array Cells**
   - Cells being refreshed highlighted in purple
   - Shows charging animation

4. **Sense Amplifiers**
   - Purple coloring during refresh
   - Shows refresh row in buffer text
   - Special styling for refresh operations

## Logic Implementation

### Core Functions

**Location**: `src/store/simulation-store/helpers.ts`

1. **transitionToHiddenRefresh()**
   - Sets up hidden refresh state
   - Configures control signals
   - Preserves prior operation context
   - Initializes active components

2. **processHiddenRefreshCycle()**
   - Handles two-phase refresh cycle
   - Toggles RAS signal
   - Updates memory matrix (3D array)
   - Manages row counter
   - **Changed**: Now uses `& 0xF` to wrap at 16 instead of `% 4096`
   - **Changed**: Accesses specific bank: `memoryMatrix[bank][row]`

3. **completeHiddenRefresh()**
   - Transitions back to IDLE
   - Clears refresh state
   - Updates refresh counters
   - Schedules next refresh

4. **handleRefreshInStepToNextEvent()**
   - Determines refresh behavior for "step to next event"
   - AUTO mode: advances tick normally
   - HIDDEN mode: initiates hidden refresh immediately

### State Handlers

**Location**: `src/store/simulation-store/state-handlers.ts`

**handleHiddenRefreshState()**:
- Called every tick when FSM is in HIDDEN_REFRESH
- Checks if wait ticks expired
- Processes refresh cycle if ready
- Completes refresh when cycles remaining = 0

**handleReadComplete()** and **handleWriteComplete()**:
- Check if refresh is due after operation
- Transition to hidden refresh if needed
- Preserve data context appropriately

### Actions

**Location**: `src/store/simulation-store/actions.ts`

**initiateHiddenRefresh()**:
- Public action to start hidden refresh
- Blocks if not in IDLE or HIDDEN_REFRESH state
- Sets up initial hidden refresh state
- Preserves last read data if available

**setRefreshMode()**: Changes refresh mode
**setTotalRowsToRefresh()**: Updates burst row count

## Timing and Scheduling

### Refresh Interval
- Configurable via `refreshInterval` (in ticks)
- Default: varies based on configuration
- Next refresh scheduled at: `tick + refreshInterval`

### Tick Management
- Each refresh row takes 2 ticks (RAS low + RAS high)
- Total refresh time: `totalRowsToRefresh * 2` ticks
- Wait ticks set to 1 for each phase
- **Changed**: Max burst rows reduced from 32 to 16

### Collision Detection
- READ/WRITE operations blocked during refresh
- CPU state set to STALLED
- Error added: "Blocked by Refresh"

## Memory Matrix Updates

### Row Refresh Logic
```typescript
// NEW: 3D array with bank isolation
const currentRow = refreshRowCounter & 0xF;  // Wrap at 16 using bitwise AND
const currentBank = state.currentAddress?.bank ?? 0;

// Access correct bank's memory and recharge all cells in target row
const newMatrix = [...memoryMatrix];
newMatrix[currentBank] = [...newMatrix[currentBank]];
newMatrix[currentBank][currentRow] = newMatrix[currentBank][currentRow].map(
  cell => ({ ...cell, charged: true })
);
```

**Key Changes**:
- Uses 3D array indexing: `memoryMatrix[bank][row][column]`
- Bitwise AND (`& 0xF`) instead of modulo for performance
- Bank-specific refresh (only refreshes current bank)

### Full Address Space
- **Changed**: Actual row counter: 0-15 (4-bit)
- **Changed**: Display visualization: 0-15 (matches actual memory)
- **Changed**: Counter wraps around: `(refreshRowCounter + 1) & 0xF`
- Memory architecture: 4 banks × 16 rows × 16 columns = 1,024 cells (1 KB)

## Lifecycle Steps

**Hidden Refresh Lifecycle** (from constants):
1. **CAS_HOLD**: CAS held low (code: CAS, component: CTRL)
2. **RAS_CYCLE**: RAS cycling (code: RAS, component: ROW_DEC)
3. **ROW_REFRESH**: Row being refreshed (code: REF, component: SENSE)
4. **RAS_HIGH**: RAS returned high (code: RHI, component: CTRL)
5. **NEXT_ROW**: Moving to next row (code: NXT, component: REF_CNT)

**Step Determination** (`use-refresh-step.ts`):
- Step 1 (RAS_CYCLE): when `RAS_N === 0`
- Step 0 (CAS_HOLD): when `cyclesRemaining > 0` and RAS high
- Step 4 (NEXT_ROW): when `cyclesRemaining === 0`

## Active Components During Refresh

**Initial Transition**:
- `REFRESH_COUNTER`
- `ROW_DECODER`
- `MEMORY_ARRAY`
- `SENSE_AMPS`

**RAS Low Phase**:
- `REFRESH_COUNTER`
- `ROW_DECODER`
- `MEMORY_ARRAY`
- `SENSE_AMPS`

**RAS High Phase**:
- `REFRESH_COUNTER`
- `SENSE_AMPS`

**With Prior Read Data**:
- Additional: `DATA_OUTPUT_REG`
- Active wires: `DATA_BUS`

## Known Behaviors

### Strengths
1. Preserves read data during refresh
2. Configurable burst length
3. Clear visual feedback
4. Proper state management
5. Collision detection

### Limitations
1. SELF refresh mode not implemented
2. No priority queue for pending operations during refresh
3. Fixed timing (no variable tRFC based on row count)
4. No partial refresh support
5. No refresh postponement mechanism

## Integration Points

### Store Integration
- Part of main simulation store
- Shares state with FSM, CPU, memory
- Actions accessible throughout app

### UI Integration
- Left panel: control and status
- Circuit view: visual feedback
- Debugger view: detailed lifecycle
- Bottom panel: waveform shows signals

### Timing Integration
- Coordinated with main tick system
- Respects wait tick mechanism
- Integrates with FSM transitions

## File Structure

```
src/
├── store/simulation-store/
│   ├── actions.ts              # initiateHiddenRefresh, setRefreshMode
│   ├── helpers.ts              # Core refresh logic functions
│   ├── state-handlers.ts       # handleHiddenRefreshState
│   └── constants.ts            # INITIAL_HIDDEN_REFRESH
├── components/
│   ├── panels/left-panel/
│   │   ├── refresh-control-section.tsx
│   │   └── refresh-control/
│   │       ├── hidden-refresh-info.tsx
│   │       ├── hidden-refresh-progress.tsx
│   │       ├── manual-refresh-trigger.tsx
│   │       ├── refresh-mode-selector.tsx
│   │       └── refresh-status-display.tsx
│   └── circuit/
│       ├── blocks/memory-block/
│       │   ├── refreshing-badge.tsx
│       │   └── memory-block.tsx
│       └── debugger-view/
│           ├── hidden-refresh-panel.tsx
│           ├── refresh-progress.tsx
│           ├── refresh-step-item.tsx
│           ├── use-refresh-step.ts
│           └── constants.ts
└── lib/
    └── types.ts                # RefreshMode, HiddenRefreshState types
```

## Changes from Memory-Size-Refactor

The memory-size-refactor implementation made the following key changes that affect refresh:

### Memory Architecture
- **Before**: 32×32 2D array (1,024 cells, flat structure)
- **After**: 4 banks × 16 rows × 16 columns 3D array (1,024 cells, bank-isolated)

### Refresh Counter Range
- **Before**: 0-4095 (12-bit), wrapped with `% 4096`
- **After**: 0-15 (4-bit), wrapped with `& 0xF`

### Burst Row Configuration
- **Before**: 1-32 rows per burst
- **After**: 1-16 rows per burst (matches actual row count)

### Memory Access Pattern
- **Before**: `memoryMatrix[row % 32][col]` (2D with modulo)
- **After**: `memoryMatrix[bank][row][col]` (3D with direct indexing)

### Refresh Logic
- **Before**: Refreshed single flat array, modulo operations
- **After**: Refreshes specific bank, bitwise operations for performance

### Address Decomposition
- **Before**: Bank from bits 25-24, Row from bits 23-12, Col from bits 9-0
- **After**: Bank from bits 9-8, Row from bits 7-4, Col from bits 3-0 (10-bit addressing)

### Visual Display
- **Before**: Showed first 16×16 of 32×32 array (slice operations)
- **After**: Shows complete 16×16 array for selected bank (no slicing)

## Summary

The current hidden refresh implementation is comprehensive and well-structured, with clear separation between logic (store), UI (components), and types. It successfully demonstrates CAS-before-RAS refresh with data preservation, configurable burst lengths, and detailed visualization across multiple UI views.

The memory-size-refactor has improved the refresh implementation by:
1. Eliminating address aliasing through proper bank isolation
2. Improving performance with bitwise operations instead of modulo
3. Aligning visual display with actual memory structure
4. Simplifying refresh logic with direct 3D array indexing
5. Reducing refresh counter range to match actual row count (0-15)

The architecture is extensible for future enhancements like SELF refresh mode or more sophisticated scheduling algorithms.

-------------------