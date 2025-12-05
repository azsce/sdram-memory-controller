# Refresh Architecture Analysis

## Overview

This document analyzes the architectural implications of supporting three refresh triggering methods (RAS-Only, CAS-before-RAS, Hidden) combined with two scheduling methods (Burst, Distributed), resulting in 6 possible refresh implementations.

**Memory Architecture**: 4 banks × 16 rows × 16 columns = 1,024 cells (1 KB)
- Bank: 2 bits (0-3)
- Row: 4 bits (0-15)  
- Column: 4 bits (0-15)
- Total: 10-bit addressing (0x000 to 0x3FF)

## Current Architecture Issues

### 1. CPU Register Clearing on Read Operations
**Issue**: Each read operation should clear all CPU registers before writing received data from memory.

**Rationale**: 
- Prevents stale data from previous operations
- Makes data flow more visible in animations
- Matches real CPU behavior (registers cleared before new data)

**Implementation Requirements**:
1. **Before Read Operation**:
   - Clear `dataOutputRegister` (set to 0 or null)
   - Clear `lastReadData` (set to null)
   - Clear any burst read buffers
   - Visual: Show empty/cleared registers in CPU block

2. **During Read Operation**:
   - Registers remain cleared
   - Animation shows empty state
   - Visual: Grayed out or "---" display

3. **After Read Completes**:
   - Write received data to `dataOutputRegister`
   - Update `lastReadData`
   - Visual: Show data appearing in registers with animation

4. **State Management**:
   ```typescript
   initiateRead: (address) => {
     // Clear registers FIRST
     set({
       dataOutputRegister: 0,
       lastReadData: null,
       // ... then start read operation
     });
   }
   
   handleReadComplete: (data) => {
     // Write new data
     set({
       dataOutputRegister: data,
       lastReadData: data,
     });
   }
   ```

5. **Visual Impact**:
   - CPU block shows register clearing animation
   - Data flow animation: Clear → Empty → Fill with new data
   - Helps students see data lifecycle clearly

### 2. External Refresh Trigger (RAS-Only Mode)
**Issue**: In RAS-Only mode, the CPU/external controller triggers refresh, not the DRAM controller.

**Impact**:
- Changes control flow fundamentally
- CPU block needs conditional rendering based on refresh method
- Requires new UI controls for manual refresh triggering
- Changes animation flow (CPU → Controller → DRAM vs Controller → DRAM)

## Three Refresh Triggering Methods

### Method 1: RAS-Only Refresh (Manual/External)
**Characteristics**:
- Controller supplies row address on address bus
- RAS goes LOW, CAS stays HIGH
- External controller tracks which row to refresh
- **Key Difference**: CPU/External controller initiates refresh

**Bank-Aware Refresh Logic**:
- **Per-Bank Refresh**: Each bank has 16 rows (0-15)
- **Refresh Counter**: Tracks current row (0-15) per bank
- **Address Bus**: Shows bank (2 bits) + row (4 bits) during refresh
- **Visualization**: Highlights specific row in specific bank

**Architectural Changes Required**:
1. **CPU Block**:
   - Add "Trigger Refresh" button (visible only in RAS-Only mode)
   - Display current refresh row counter (0-15)
   - Display current refresh bank (0-3)
   - Show address bus with bank + row address during refresh
   
2. **Controller Block**:
   - Receives refresh command from CPU
   - Manages address bus for bank + row selection
   - Different animation: CPU → Controller → DRAM
   - Must precharge target bank before refresh
   
3. **State Management**:
   - `refreshRowCounter` managed by controller (0-15, wraps)
   - `refreshBankCounter` managed by controller (0-3, wraps)
   - External trigger action in simulation store
   - Address bus shows: `[bank:2][row:4]` during refresh
   - After refreshing all rows in bank, move to next bank

4. **Animation Flow**:
   ```
   RAS-Only: CPU → [Trigger Refresh] → Controller → [Address Bus: Bank X, Row Y] → DRAM Bank X
   ```

5. **Refresh Sequence**:
   ```
   Bank 0, Row 0 → Bank 0, Row 1 → ... → Bank 0, Row 15 →
   Bank 1, Row 0 → Bank 1, Row 1 → ... → Bank 1, Row 15 →
   Bank 2, Row 0 → Bank 2, Row 1 → ... → Bank 2, Row 15 →
   Bank 3, Row 0 → Bank 3, Row 1 → ... → Bank 3, Row 15 →
   (wrap back to Bank 0, Row 0)
   ```

### Method 2: CAS-before-RAS (CBR) - Automatic
**Characteristics**:
- No address needed (chip uses internal counter)
- CAS goes LOW before RAS goes LOW
- DRAM chip manages row counter internally
- **Key Difference**: Controller initiates, chip manages counter

**Bank-Aware Refresh Logic**:
- **Internal Counter**: DRAM chip tracks bank + row internally
- **Refresh Sequence**: Same as RAS-Only (Bank 0-3, Row 0-15 each)
- **Visualization**: Shows which bank/row is being refreshed (from internal state)
- **No Address Bus**: Address bus not used (internal counter)

**Architectural Changes Required**:
1. **CPU Block**:
   - No refresh trigger button
   - Shows "Refresh in progress" indicator only
   - Shows current bank/row being refreshed (for visualization)
   
2. **Controller Block**:
   - Automatically triggers refresh based on timing
   - Sends CBR signal sequence (CAS LOW → RAS LOW)
   - No address bus involvement
   - Must precharge all banks before refresh (global operation)
   
3. **State Management**:
   - `refreshRowCounter` managed internally (0-15, visible for visualization)
   - `refreshBankCounter` managed internally (0-3, visible for visualization)
   - Automatic trigger based on timing
   - Internal counters increment automatically
   
4. **Animation Flow**:
   ```
   CBR: Controller → [CAS LOW → RAS LOW] → DRAM (internal counter) → Bank X, Row Y refreshed
   ```

5. **Refresh Sequence**:
   ```
   Same as RAS-Only, but counter is internal to DRAM chip:
   Bank 0, Row 0 → Bank 0, Row 1 → ... → Bank 0, Row 15 →
   Bank 1, Row 0 → ... → Bank 3, Row 15 → (wrap)
   ```

### Method 3: Hidden Refresh (Piggyback)
**Characteristics**:
- Must follow a READ operation
- CAS stays LOW (data valid), RAS cycles
- Refresh "hidden" during read cycle
- **Key Difference**: Opportunistic, requires active read

**Bank-Aware Refresh Logic**:
- **Opportunistic**: Refreshes row in currently active bank
- **Read-Dependent**: Can only refresh when READ operation occurs
- **Bank-Specific**: Refreshes row in the bank that was just read from
- **Counter Management**: Tracks which row to refresh next in each bank
- **Visualization**: Shows refresh happening in same bank as read

**Architectural Changes Required**:
1. **CPU Block**:
   - No manual trigger
   - Shows "Hidden refresh during read" indicator
   - Shows which bank/row is being refreshed
   
2. **Controller Block**:
   - Detects end of READ operation
   - Extends read cycle to perform refresh
   - Keeps CAS LOW, cycles RAS
   - Refreshes row in the bank that was just accessed
   
3. **State Management**:
   - Requires active READ operation
   - Preserves read data during refresh
   - More complex state transitions
   - Per-bank refresh counters (each bank tracks its own next row)
   - `hiddenRefreshCounters: [bank0Row, bank1Row, bank2Row, bank3Row]`
   
4. **Animation Flow**:
   ```
   Hidden: READ Bank X → [Data Valid, CAS LOW] → [RAS Cycle] → Refresh Row Y in Bank X → [Data Still Valid]
   ```

5. **Refresh Sequence**:
   ```
   Depends on read pattern:
   - READ from Bank 0 → Refresh next row in Bank 0
   - READ from Bank 2 → Refresh next row in Bank 2
   - Each bank maintains independent refresh counter
   - If no reads to a bank, that bank's rows don't get refreshed (potential data loss!)
   ```

6. **Important Constraint**:
   - Hidden refresh requires balanced read access across all banks
   - If one bank is never read, its rows never refresh → data loss
   - System must track "refresh debt" per bank
   - May need to force reads to under-accessed banks

## Two Scheduling Methods

### Burst Refresh
- All rows refreshed consecutively
- Long pause (e.g., 4096 rows × 60ns = ~0.25ms)
- Simple logic, infrequent interruption

### Distributed Refresh
- One row per interval (e.g., every 15.6µs)
- Short pauses (60ns each)
- Frequent interruptions, smoother operation

## Bank-Aware Refresh Visualization

### Memory Block Display
**Current Architecture**: Shows one bank at a time (16×16 grid)
- Bank selector shows which bank is displayed
- During refresh, highlight the row being refreshed in the displayed bank
- If refreshing a different bank, show indicator: "Refreshing Bank X, Row Y"

### Refresh Visualization Requirements
1. **Row Highlighting**: 
   - When Bank 0, Row 5 is being refreshed, highlight Row 5 in Bank 0's display
   - If displaying Bank 1, show "Bank 0 refreshing" indicator

2. **Bank Indicator**:
   - Show which bank is currently being refreshed
   - Show refresh progress: "Bank 2, Row 8/15"

3. **Multi-Bank Progress**:
   - For burst refresh: Show "Refreshing all banks: Bank X, Row Y"
   - For distributed refresh: Show "Next: Bank X, Row Y"

4. **Refresh Counter Display**:
   - RAS-Only: Show external counter (Bank X, Row Y)
   - CBR: Show internal counter state (Bank X, Row Y)
   - Hidden: Show per-bank counters (B0:R3, B1:R7, B2:R2, B3:R5)

### Refresh Logic with Banks

**Burst Refresh Sequence** (all banks, all rows):
```
Total refreshes: 4 banks × 16 rows = 64 refresh operations
Time: 64 × tRFC (e.g., 64 × 60ns = 3.84µs)

Sequence:
Bank 0: Row 0, 1, 2, ..., 15
Bank 1: Row 0, 1, 2, ..., 15
Bank 2: Row 0, 1, 2, ..., 15
Bank 3: Row 0, 1, 2, ..., 15
```

**Distributed Refresh Sequence** (one row at a time):
```
Interval: retention_time / (4 banks × 16 rows) = 64ms / 64 = 1ms per row
Time per refresh: tRFC (e.g., 60ns)

Sequence:
T=0ms:    Bank 0, Row 0
T=1ms:    Bank 0, Row 1
T=2ms:    Bank 0, Row 2
...
T=15ms:   Bank 0, Row 15
T=16ms:   Bank 1, Row 0
T=17ms:   Bank 1, Row 1
...
T=63ms:   Bank 3, Row 15
T=64ms:   Bank 0, Row 0 (wrap)
```

**Hidden Refresh Sequence** (opportunistic, per-bank):
```
Depends on read pattern:
- READ Bank 0 → Refresh next row in Bank 0 (e.g., Row 3)
- READ Bank 0 → Refresh next row in Bank 0 (e.g., Row 4)
- READ Bank 2 → Refresh next row in Bank 2 (e.g., Row 0)
- READ Bank 0 → Refresh next row in Bank 0 (e.g., Row 5)

Each bank maintains independent counter:
Bank 0: currentRow = 5
Bank 1: currentRow = 0 (never read, never refreshed!)
Bank 2: currentRow = 1
Bank 3: currentRow = 0 (never read, never refreshed!)
```

## Six Possible Combinations

| # | Trigger Method | Schedule Method | Controller Manages Counter | External Trigger | Bank-Aware | Total Refreshes | Complexity |
|---|----------------|-----------------|---------------------------|------------------|------------|-----------------|------------|
| 1 | RAS-Only | Burst | ✅ Yes (Bank+Row) | ✅ Yes | ✅ Sequential | 64 (4×16) | High |
| 2 | RAS-Only | Distributed | ✅ Yes (Bank+Row) | ✅ Yes | ✅ Sequential | 1 per interval | High |
| 3 | CBR | Burst | ❌ No (chip internal) | ❌ No | ✅ Sequential | 64 (4×16) | Medium |
| 4 | CBR | Distributed | ❌ No (chip internal) | ❌ No | ✅ Sequential | 1 per interval | Low |
| 5 | Hidden | Burst | ❌ No (opportunistic) | ❌ No | ⚠️ Per-bank | 64 (if all banks read) | Very High |
| 6 | Hidden | Distributed | ❌ No (opportunistic) | ❌ No | ⚠️ Per-bank | 1 per read | High |

**Notes**:
- **Sequential**: Refreshes banks in order (0→1→2→3), then rows in order (0→15)
- **Per-bank**: Each bank refreshes independently based on read access
- **Total Refreshes**: Number of refresh operations per complete cycle

## Architectural Components Affected

### 1. Refresh Configuration Dialog
**Changes**:
- Add "Trigger Method" button group (3 buttons: RAS-Only, CBR, Hidden)
- Conditional display based on trigger method:
  - RAS-Only: Show "External trigger enabled" note
  - CBR: Show "Automatic (chip internal counter)" note
  - Hidden: Show "Requires active READ operations" note
- Keep existing "Schedule Method" (Burst/Distributed)

### 2. CPU Block Component
**Changes**:
- Conditional rendering based on `refreshConfig.triggerMethod`
- **RAS-Only Mode**:
  - Show "Trigger Refresh" button
  - Display refresh row counter
  - Show address bus with row address
  - Enable manual refresh triggering
- **CBR/Hidden Mode**:
  - Hide trigger button
  - Show status indicator only

### 3. Controller Block Component
**Changes**:
- Different signal sequences based on trigger method:
  - RAS-Only: Receive trigger from CPU, manage address bus
  - CBR: Send CAS-before-RAS sequence
  - Hidden: Extend read cycle, keep CAS LOW
- Animation updates for each method

### 4. DRAM Block Component
**Changes**:
- Visual indicators for refresh method:
  - RAS-Only: Show external row address
  - CBR: Show "Internal counter" indicator
  - Hidden: Show "Piggyback refresh" indicator

### 5. Animation System
**Changes**:
- Three different animation flows:
  1. **RAS-Only**: CPU → Controller → Address Bus → DRAM
  2. **CBR**: Controller → Signal Sequence → DRAM
  3. **Hidden**: READ → Extended Cycle → Refresh → Data Valid

### 6. State Management
**Changes**:
```typescript
interface RefreshConfig {
  triggerMethod: "RAS_ONLY" | "CBR" | "HIDDEN";  // NEW
  scheduleMethod: "BURST" | "DISTRIBUTED";       // Renamed from 'method'
  burstPeriod: number;
  distributedInterval: number;
  retentionTime: number;
  tRFC: number;
}

interface RefreshState {
  // ... existing fields ...
  triggerMethod: "RAS_ONLY" | "CBR" | "HIDDEN";  // NEW
  externalTriggerEnabled: boolean;                // NEW (for RAS-Only)
  rowCounterExternal: boolean;                    // NEW (true for RAS-Only)
  
  // Bank-aware refresh tracking (4 banks × 16 rows)
  currentRefreshBank: number;                     // NEW (0-3)
  currentRefreshRow: number;                      // NEW (0-15) - was just 'currentRow'
  
  // For Hidden refresh: per-bank counters
  hiddenRefreshCounters: [number, number, number, number];  // NEW [bank0, bank1, bank2, bank3]
  
  // Refresh debt tracking (for Hidden refresh)
  refreshDebtPerBank: [number, number, number, number];     // NEW - rows behind schedule per bank
}

// Memory matrix structure (from memory-size-refactor)
interface MemoryCell {
  bank: number;      // 0-3
  row: number;       // 0-15
  column: number;    // 0-15
  value: number;     // 0-255
  charged: boolean;  // Capacitor state
}

// 3D array: memoryMatrix[bank][row][column]
type MemoryMatrix = MemoryCell[][][];  // [4][16][16]
```

## Implementation Complexity Analysis

### Low Complexity (Recommended for MVP)
**CBR + Distributed** (Current implementation)
- Automatic triggering
- Internal counter (hidden)
- Frequent small pauses
- No UI changes needed

### Medium Complexity
**CBR + Burst**
- Automatic triggering
- Internal counter (hidden)
- Infrequent long pauses
- Minimal UI changes

**RAS-Only + Distributed**
- External triggering
- External counter (visible)
- Frequent small pauses
- Moderate UI changes (trigger button)

### High Complexity
**RAS-Only + Burst**
- External triggering
- External counter (visible)
- Infrequent long pauses
- Moderate UI changes

**Hidden + Distributed**
- Opportunistic triggering
- Requires active reads
- Complex state management
- Significant UI changes

### Very High Complexity
**Hidden + Burst**
- Opportunistic triggering
- Requires dummy read
- Very complex state management
- Significant UI changes

## Recommended Implementation Strategy

### Phase 1: Core Functionality (Current)
- ✅ CBR + Distributed (already designed)
- ✅ CBR + Burst (minor addition)

### Phase 2: External Trigger Support
- Add RAS-Only + Distributed
- Add RAS-Only + Burst
- Implement CPU trigger button
- Update animations

### Phase 3: Advanced Features
- Add Hidden + Distributed
- Add Hidden + Burst
- Complex state management
- Advanced animations

## Key Questions to Resolve

1. **Scope**: Should we support all 6 combinations or start with a subset?
   - Recommendation: Start with CBR (Burst + Distributed), add RAS-Only later

2. **UI Complexity**: How much conditional rendering is acceptable?
   - Recommendation: Use feature flags to enable/disable trigger methods

3. **Educational Value**: Which methods are most important for learning?
   - Recommendation: CBR (most common), RAS-Only (shows external control), Hidden (advanced)

4. **Animation System**: Can current system handle three different flows?
   - Recommendation: Refactor animation system to support multiple flows

5. **Testing**: How to test all combinations?
   - Recommendation: Unit tests for each trigger method, integration tests for combinations

## Proposed Spec Changes

### Requirements Changes
1. Split "Refresh Method" into:
   - "Trigger Method" (RAS-Only, CBR, Hidden)
   - "Schedule Method" (Burst, Distributed)

2. Add requirements for:
   - External refresh triggering (RAS-Only)
   - CPU block conditional rendering
   - Animation flow variations
   - Register clearing on read operations

3. Add validation for:
   - Hidden refresh requires active reads
   - RAS-Only requires external counter management

### Design Changes
1. Refactor RefreshConfig to separate trigger and schedule
2. Add external trigger action to simulation store
3. Design three animation flows
4. Update CPU block with conditional rendering
5. Update controller block with method-specific logic

### Tasks Changes
1. Add tasks for trigger method selection
2. Add tasks for CPU block updates
3. Add tasks for animation system refactoring
4. Add tasks for register clearing
5. Add tasks for method-specific state management

## Conclusion

Supporting all three trigger methods significantly increases complexity. Recommend:
1. **Start with CBR** (Burst + Distributed) - already designed
2. **Add RAS-Only** as Phase 2 - moderate complexity, high educational value
3. **Add Hidden** as Phase 3 - high complexity, advanced feature

This phased approach allows incremental development while maintaining system stability.
