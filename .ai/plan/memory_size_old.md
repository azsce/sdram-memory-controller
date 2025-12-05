# Memory Size Architecture Analysis Report

## Executive Summary

The current SDRAM simulator has a **fundamental architectural mismatch** between the visual memory array representation and the actual SDRAM addressing scheme. The visual memory array is hardcoded to 16×16 cells (256 cells total), while the system claims to support a full SDRAM address space with 4 banks, 4096 rows, and 1024 columns per bank (16,777,216 addressable locations). This creates confusion and incorrect behavior when users select addresses outside the visual range.

**Impact Scope**: This requires a major refactoring across the entire application including:
- Memory store and state management
- Memory block visualization components
- Left panel address selection UI
- CPU block address display
- Memory controller logic
- Row/column decoder components

---

## Current Implementation Analysis

### 1. Memory Matrix Storage

**Location**: `src/store/simulation-store/utils.ts`

```typescript
export const createInitialMemoryMatrix = () => {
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
```

**Current State**:
- Physical storage: **32×32 matrix** (1,024 cells)
- Each cell stores: row index, column index, 8-bit value, charged state
- Total memory footprint: ~4KB for the matrix structure

**Problem**: This 32×32 matrix is supposed to represent a memory system with 4096 rows × 1024 columns = 4,194,304 cells per bank!

### 2. Visual Display

**Location**: `src/components/circuit/blocks/memory-block/constants.ts`

```typescript
export const DISPLAY_SIZE = 16;
export const CELL_SIZE = 18;
```

**Location**: `src/components/circuit/blocks/memory-block/memory-array.tsx`

```typescript
{memoryMatrix.slice(0, DISPLAY_SIZE).map((row, rowIdx) => (
  <g key={rowIdx}>
    {row.slice(0, DISPLAY_SIZE).map((cell, colIdx) => (
      <MemoryCell
        key={`${String(rowIdx)}-${String(colIdx)}`}
        cell={cell}
        // ...
      />
    ))}
  </g>
))}
```

**Current State**:
- Visual display: **16×16 grid** (256 visible cells)
- Only shows first 16 rows and 16 columns of the 32×32 matrix
- Cell size: 18px × 18px
- Total visual area: ~288px × 288px

**Problem**: The visual grid shows only 0.006% of the claimed address space!

### 3. Address Decomposition

**Location**: `src/store/simulation-store/utils.ts`

```typescript
export const decomposeAddress = (linearAddress: number): DecomposedAddress => ({
  bank: (linearAddress >> 24) & 0x3,      // Bits 25-24: Bank (0-3)
  row: (linearAddress >> 12) & 0xfff,     // Bits 23-12: Row (0-4095)
  column: linearAddress & 0x3ff,          // Bits 9-0: Column (0-1023)
  fullAddress: linearAddress,
});
```

**Current State**:
- Bank: 2 bits → 4 banks (0-3) ✓
- Row: 12 bits → 4096 rows (0-4095) ✓
- Column: 10 bits → 1024 columns (0-1023) ✓
- Total addressable space: 4 × 4096 × 1024 = **16,777,216 locations**

**Problem**: The addressing scheme is correct for a real SDRAM chip, but there's no actual storage backing it!

### 4. Address Selection UI

**Location**: `src/components/panels/left-panel/constants.ts`

```typescript
export const MEMORY_CONFIG = {
  MAX_BANKS: 4,
  MAX_ROWS: 4095,
  MAX_COLUMNS: 1023,
  MAX_DATA_VALUE: 255,
  // ...
} as const;
```

**Location**: `src/components/panels/left-panel/address-selection-section.tsx`

```typescript
<input
  type="range"
  min="0"
  max={MEMORY_CONFIG.MAX_ROWS}  // 4095
  value={selectedRow}
  // ...
/>
```

**Current State**:
- UI allows selection of rows 0-4095
- UI allows selection of columns 0-1023
- UI allows selection of banks 0-3

**Problem**: Users can select row 3000, column 500, but the actual memory matrix only has 32 rows and 32 columns!

### 5. Memory Access Logic

**Location**: `src/store/simulation-store/helpers.ts`

```typescript
export const readMemoryData = (state: SimulationState): number => {
  const { memoryMatrix, columnAddressCounter, currentAddress } = state;
  const row = currentAddress?.row ?? 0;
  const col = columnAddressCounter % 32;
  return memoryMatrix[row % 32]?.[col]?.value ?? 0;
};
```

**Current State**:
- Uses modulo operator (`% 32`) to wrap addresses into the 32×32 matrix
- Row 3000 maps to row 8 (3000 % 32 = 8)
- Column 500 maps to column 20 (500 % 32 = 20)

**Problem**: This creates **address aliasing** where multiple logical addresses map to the same physical cell. For example:
- Address (Bank 0, Row 0, Col 0) → Cell [0][0]
- Address (Bank 0, Row 32, Col 0) → Cell [0][0]
- Address (Bank 0, Row 64, Col 0) → Cell [0][0]
- Address (Bank 0, Row 3000, Col 0) → Cell [8][0]

### 6. Visual Cell Highlighting

**Location**: `src/components/circuit/blocks/memory-block/memory-cell.tsx`

```typescript
const isActiveCell = useMemo(
  () => activeRow % DISPLAY_SIZE === rowIdx && activeCol % DISPLAY_SIZE === colIdx,
  [activeRow, activeCol, rowIdx, colIdx]
);
```

**Current State**:
- Uses modulo operator (`% DISPLAY_SIZE`) to map logical addresses to visual cells
- Row 3000 displays as row 8 (3000 % 16 = 8)
- Column 500 displays as column 4 (500 % 16 = 4)

**Problem**: The visual representation is misleading. When a user selects row 3000, they see row 8 highlighted, which is confusing.

### 7. Row Decoder Display

**Location**: `src/components/circuit/blocks/memory-block/row-decoder.tsx`

```typescript
const isActiveWL = activeRow % DISPLAY_SIZE === i * 2;
```

**Current State**:
- Shows 8 word lines representing 16 rows (2 rows per word line)
- Uses modulo to map logical row to visual word line

**Problem**: The row decoder shows "Row 8" when the actual selected row is 3000.

---

## Architectural Issues

### Issue 1: Semantic Confusion

**What users think they're seeing**: A real SDRAM memory array with 4096 rows and 1024 columns.

**What they're actually seeing**: A 16×16 visualization window that shows a modulo-mapped subset of a 32×32 physical array.

**Impact**: Educational value is compromised. Users cannot understand the relationship between addresses and memory locations.

### Issue 2: Address Aliasing

**Problem**: Multiple logical addresses map to the same physical cell.

**Example**:
- Writing 0xAA to (Bank 0, Row 0, Col 0)
- Writing 0x55 to (Bank 0, Row 32, Col 0)
- Result: Cell [0][0] contains 0x55 (the second write overwrites the first)

**Impact**: Burst reads, sequential access patterns, and refresh operations don't behave realistically.

### Issue 3: Refresh Logic Inconsistency

**Location**: `src/store/simulation-store/helpers.ts`

```typescript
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
    // ...
  }
};
```

**Current State**:
- Refresh counter can go from 0 to 4095
- But only 32 physical rows exist
- Uses modulo to wrap: `refreshRowCounter % 32`

**Problem**: The system claims to refresh 4096 rows but only refreshes 32 physical rows repeatedly.

### Issue 4: Bank Isolation Not Implemented

**Current State**:
- The system has 4 bank state objects tracking active rows
- But there's only ONE shared 32×32 memory matrix
- No per-bank storage separation

**Problem**: Banks should have independent memory arrays. Currently, all banks share the same physical storage, which is incorrect.

---

## Design Options

### Option 1: Full-Scale Simulation (Realistic but Heavy)

**Approach**: Create actual storage for 4 banks × 4096 rows × 1024 columns.

**Storage Requirements**:
- 4 banks × 4096 rows × 1024 columns = 16,777,216 cells
- Each cell: 1 byte value + 1 bit charged state ≈ 2 bytes
- Total: ~32 MB of memory

**Pros**:
- Completely accurate simulation
- No address aliasing
- Realistic refresh behavior
- Can demonstrate real memory patterns

**Cons**:
- High memory footprint (32 MB)
- Slower initialization
- Slower state updates
- Overkill for educational purposes

**Visual Strategy**:
- Show a "viewport" into the memory array
- Display current row being accessed
- Show surrounding rows for context
- Use scrolling or paging to navigate

### Option 2: Reduced but Consistent Scale (Recommended)

**Approach**: Reduce the address space to match a smaller but consistent memory size.

**Proposed Configuration**:
- Banks: 4 (keep as-is)
- Rows per bank: 256 (reduced from 4096)
- Columns per row: 256 (reduced from 1024)
- Total cells: 4 × 256 × 256 = 262,144 cells
- Storage: ~512 KB

**Address Decomposition**:
```typescript
bank: (address >> 16) & 0x3      // Bits 17-16: Bank (0-3)
row: (address >> 8) & 0xff       // Bits 15-8: Row (0-255)
column: address & 0xff           // Bits 7-0: Column (0-255)
```

**Visual Display**:
- Show 16×16 viewport (256 cells visible)
- Display represents actual cells at the selected address
- Add row/column offset indicators
- Show "viewing rows 0-15 of 256" label

**Pros**:
- Manageable memory footprint
- No address aliasing
- Consistent addressing
- Still demonstrates all SDRAM concepts
- Visual array represents real memory

**Cons**:
- Not full-scale SDRAM
- Requires updating address bit layout

### Option 3: Hybrid Approach (Sparse Storage)

**Approach**: Use a sparse data structure (Map/Object) to store only accessed cells.

**Storage**:
```typescript
type MemoryKey = `${bank}-${row}-${col}`;
const memory = new Map<MemoryKey, MemoryCell>();
```

**Pros**:
- Can support full address space
- Only stores accessed cells
- Memory efficient for typical usage

**Cons**:
- More complex implementation
- Harder to visualize "empty" vs "unaccessed" cells
- Refresh logic becomes more complex

### Option 4: Windowed View (Current Matrix, Better Mapping)

**Approach**: Keep 32×32 physical matrix but make it a "sliding window" into the address space.

**Logic**:
- When user selects row 3000, load rows 2992-3023 into the matrix
- Visual display shows rows 3000-3015 (centered on selection)
- Matrix acts as a cache of recently accessed rows

**Pros**:
- Minimal storage changes
- Can support full address space
- Visual display is accurate for current region

**Cons**:
- Complex cache invalidation logic
- Need to handle window boundaries
- Refresh logic becomes complicated
- Data loss when window moves

---

## Recommended Solution: Option 2 (Reduced but Consistent Scale)

### Rationale

1. **Educational Focus**: The simulator is for learning SDRAM concepts, not simulating a production chip. A 256×256 array per bank is sufficient to demonstrate:
   - Row activation and precharge
   - Column access and burst modes
   - Bank interleaving
   - Refresh cycles
   - Address decomposition

2. **Visual Clarity**: A 16×16 viewport into a 256×256 array is comprehensible. Users can understand "I'm viewing rows 48-63 of 256 total rows."

3. **Performance**: 512 KB of memory is negligible for modern systems and allows fast state updates.

4. **Consistency**: Every address the user can select maps to a real, unique cell. No aliasing, no confusion.

### Implementation Changes Required

#### 1. Memory Store Changes

**File**: `src/store/simulation-store/utils.ts`

```typescript
// New configuration
const BANKS = 4;
const ROWS_PER_BANK = 256;
const COLS_PER_ROW = 256;

export const createInitialMemoryMatrix = () => {
  // Create 4 banks, each with 256×256 cells
  const banks: MemoryCell[][][] = [];
  
  for (let b = 0; b < BANKS; b++) {
    banks[b] = [];
    for (let r = 0; r < ROWS_PER_BANK; r++) {
      banks[b][r] = [];
      for (let c = 0; c < COLS_PER_ROW; c++) {
        const randomValues = crypto.getRandomValues(new Uint8Array(2));
        banks[b][r][c] = {
          bank: b,
          row: r,
          column: c,
          value: randomValues[0],
          charged: randomValues[1] > 127,
        };
      }
    }
  }
  
  return banks;
};

export const decomposeAddress = (linearAddress: number): DecomposedAddress => ({
  bank: (linearAddress >> 16) & 0x3,    // Bits 17-16
  row: (linearAddress >> 8) & 0xff,     // Bits 15-8
  column: linearAddress & 0xff,         // Bits 7-0
  fullAddress: linearAddress,
});
```

#### 2. Type Changes

**File**: `src/lib/types.ts`

```typescript
export interface MemoryCell {
  bank: number;    // Add bank field
  row: number;
  column: number;
  value: number;
  charged: boolean;
}

export interface SimulationState {
  // ... other fields ...
  
  // Change from 2D to 3D array (bank → row → column)
  memoryMatrix: MemoryCell[][][];
  
  // ... other fields ...
}
```

#### 3. Memory Access Changes

**File**: `src/store/simulation-store/helpers.ts`

```typescript
export const readMemoryData = (state: SimulationState): number => {
  const { memoryMatrix, columnAddressCounter, currentAddress } = state;
  
  if (!currentAddress) return 0;
  
  const bank = currentAddress.bank;
  const row = currentAddress.row;
  const col = columnAddressCounter;
  
  // Direct access, no modulo needed
  return memoryMatrix[bank]?.[row]?.[col]?.value ?? 0;
};

export const updateMemoryCell = (
  set: (partial: Partial<SimulationState> | ((state: SimulationState) => Partial<SimulationState>)) => void,
  bank: number,
  row: number,
  col: number,
  value: number
) => {
  set(state => {
    const newMatrix = [...state.memoryMatrix];
    newMatrix[bank] = [...newMatrix[bank]];
    newMatrix[bank][row] = [...newMatrix[bank][row]];
    newMatrix[bank][row][col] = { 
      ...newMatrix[bank][row][col], 
      value, 
      charged: true 
    };
    return { memoryMatrix: newMatrix };
  });
};
```

#### 4. Visual Display Changes

**File**: `src/components/circuit/blocks/memory-block/memory-array.tsx`

```typescript
interface MemoryArrayProps {
  readonly memoryMatrix: ReadonlyArray<ReadonlyArray<ReadonlyArray<{ readonly charged: boolean }>>>;
  readonly activeBank: number;
  readonly activeRow: number;
  readonly activeCol: number;
  readonly isHiddenRefreshing: boolean;
  readonly currentRefreshRow: number;
  readonly showCircuitView: boolean;
}

const MemoryArrayComponent = ({
  memoryMatrix,
  activeBank,
  activeRow,
  activeCol,
  // ...
}: MemoryArrayProps) => {
  // Calculate viewport offset (center on active row)
  const viewportStartRow = Math.max(0, activeRow - 8);
  const viewportEndRow = Math.min(255, viewportStartRow + 16);
  
  // Get the current bank's memory
  const bankMemory = memoryMatrix[activeBank] || [];
  
  return (
    <g transform="translate(70, 60)">
      <text className="fill-muted-foreground text-[9px]">
        Memory Array (Bank {activeBank}, Rows {viewportStartRow}-{viewportEndRow})
      </text>
      
      <g transform="translate(0, 12)">
        {bankMemory.slice(viewportStartRow, viewportEndRow).map((row, displayRowIdx) => {
          const actualRowIdx = viewportStartRow + displayRowIdx;
          return (
            <g key={actualRowIdx}>
              {row.slice(0, DISPLAY_SIZE).map((cell, colIdx) => (
                <MemoryCell
                  key={`${actualRowIdx}-${colIdx}`}
                  cell={cell}
                  rowIdx={displayRowIdx}
                  colIdx={colIdx}
                  activeRow={activeRow}
                  activeCol={activeCol}
                  isHiddenRefreshing={isHiddenRefreshing}
                  currentRefreshRow={currentRefreshRow}
                  showCircuitView={showCircuitView}
                />
              ))}
            </g>
          );
        })}
      </g>
    </g>
  );
};
```

#### 5. Left Panel UI Changes

**File**: `src/components/panels/left-panel/constants.ts`

```typescript
export const MEMORY_CONFIG = {
  MAX_BANKS: 4,
  MAX_ROWS: 255,        // Changed from 4095
  MAX_COLUMNS: 255,     // Changed from 1023
  MAX_DATA_VALUE: 255,
  // ...
} as const;
```

#### 6. Row Decoder Changes

**File**: `src/components/circuit/blocks/memory-block/row-decoder.tsx`

```typescript
// Remove modulo operations, use direct row values
const isActiveWL = activeRow === i * 2;
const isRefreshingRow = isHiddenRefreshing && currentRefreshRow === i * 2;
```

#### 7. Memory Cell Changes

**File**: `src/components/circuit/blocks/memory-block/memory-cell.tsx`

```typescript
// Remove modulo operations
const isActiveCell = useMemo(
  () => activeRow === rowIdx && activeCol === colIdx,
  [activeRow, activeCol, rowIdx, colIdx]
);

const isActiveRowCell = useMemo(
  () => activeRow === rowIdx,
  [activeRow, rowIdx]
);
```

#### 8. Refresh Logic Changes

**File**: `src/store/simulation-store/helpers.ts`

```typescript
export const processHiddenRefreshCycle = (
  set: (partial: Partial<SimulationState>) => void,
  state: SimulationState,
  hiddenRefresh: SimulationState["hiddenRefresh"],
  refreshRowCounter: number,
  memoryMatrix: SimulationState["memoryMatrix"]
) => {
  const isRasLow = state.controlSignals.RAS_N === 0;

  if (!isRasLow) {
    const currentRow = refreshRowCounter % 256;  // Changed from 32
    const currentBank = state.currentAddress?.bank ?? 0;
    
    const newMatrix = [...memoryMatrix];
    newMatrix[currentBank] = [...newMatrix[currentBank]];
    newMatrix[currentBank][currentRow] = newMatrix[currentBank][currentRow].map(
      cell => ({ ...cell, charged: true })
    );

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
      refreshRowCounter: (refreshRowCounter + 1) % 256,  // Changed from 4096
      hiddenRefresh: {
        ...hiddenRefresh,
        cyclesRemaining: hiddenRefresh.cyclesRemaining - 1,
        rowsRefreshed: hiddenRefresh.rowsRefreshed + 1,
      },
      activeComponents: ["REFRESH_COUNTER", "SENSE_AMPS"],
    });
  }
};
```

#### 9. Controller Block Changes

**File**: `src/components/circuit/blocks/controller-block/address-path-section.tsx`

Update address display to show correct bit ranges:
- Bank: Bits 17-16 (2 bits)
- Row: Bits 15-8 (8 bits)
- Column: Bits 7-0 (8 bits)

#### 10. CPU Block Changes

**File**: `src/components/circuit/blocks/cpu-block/utils.ts`

Update address formatting to reflect new bit layout:

```typescript
export const formatAddress = (address: number): string => {
  const bank = (address >> 16) & 0x3;
  const row = (address >> 8) & 0xff;
  const col = address & 0xff;
  return `B${bank}:R${row}:C${col}`;
};
```

---

## Migration Strategy

### Phase 1: Core Data Structure (High Risk)
1. Update `createInitialMemoryMatrix()` to create 3D array
2. Update `SimulationState` type definition
3. Update `decomposeAddress()` function
4. Update all memory access functions (`readMemoryData`, `updateMemoryCell`)

**Testing**: Ensure app doesn't crash, basic read/write works

### Phase 2: Memory Operations (Medium Risk)
1. Update state handlers for read/write operations
2. Update refresh logic
3. Update burst mode logic
4. Fix bank isolation

**Testing**: Verify read/write operations, refresh cycles

### Phase 3: Visual Components (Low Risk)
1. Update memory array component
2. Update memory cell component
3. Update row decoder
4. Update column decoder
5. Add viewport indicators

**Testing**: Verify visual display matches selected addresses

### Phase 4: UI Controls (Low Risk)
1. Update left panel constants
2. Update address selection ranges
3. Update quick address presets
4. Add viewport navigation controls

**Testing**: Verify address selection, UI responsiveness

### Phase 5: Controller & CPU (Low Risk)
1. Update controller block address display
2. Update CPU block address formatting
3. Update debugger view

**Testing**: Verify address displays are correct

---

## Testing Checklist

### Functional Tests
- [ ] Select address (B0, R0, C0) → Write 0xAA → Read → Verify 0xAA
- [ ] Select address (B0, R255, C255) → Write 0x55 → Read → Verify 0x55
- [ ] Write to (B0, R10, C5) → Write to (B1, R10, C5) → Verify different cells
- [ ] Burst read from (B0, R50, C100) → Verify sequential columns
- [ ] Refresh cycle → Verify all cells in row are recharged
- [ ] Bank interleaving → Verify independent bank operations

### Visual Tests
- [ ] Select row 0 → Verify visual shows rows 0-15
- [ ] Select row 128 → Verify visual shows rows 120-135
- [ ] Select row 255 → Verify visual shows rows 240-255
- [ ] Active cell highlighting matches selected address
- [ ] Row decoder shows correct active row
- [ ] Column decoder shows correct active column

### Edge Cases
- [ ] Address wraparound (what happens at row 255, col 255?)
- [ ] Bank switching during active row
- [ ] Refresh during burst operation
- [ ] Multiple writes to same cell
- [ ] Read from uninitialized cell

---

## Performance Considerations

### Memory Footprint
- Current: ~4 KB (32×32 matrix)
- Proposed: ~512 KB (4 banks × 256×256)
- Increase: 128x

**Mitigation**: Modern browsers can easily handle 512 KB. This is negligible compared to typical web app memory usage.

### Initialization Time
- Current: ~1 ms (1,024 cells)
- Proposed: ~50 ms (262,144 cells)

**Mitigation**: Initialization happens once on app load. 50ms is imperceptible to users.

### State Update Performance
- Concern: Immutable updates of large arrays
- Current approach: Spread operator creates shallow copies

**Optimization**: Consider using Immer.js for efficient immutable updates:

```typescript
import { produce } from 'immer';

set(produce(state => {
  state.memoryMatrix[bank][row][col].value = newValue;
  state.memoryMatrix[bank][row][col].charged = true;
}));
```

### Rendering Performance
- Visual display: Still only 16×16 cells (256 DOM elements)
- No change in rendering complexity

---

## Alternative: Lazy Initialization

If 512 KB is still a concern, consider lazy initialization:

```typescript
export const createInitialMemoryMatrix = () => {
  const banks: MemoryCell[][][] = [];
  
  for (let b = 0; b < 4; b++) {
    banks[b] = [];
    for (let r = 0; r < 256; r++) {
      banks[b][r] = [];
      // Don't initialize columns yet
    }
  }
  
  return banks;
};

// Initialize cells on first access
const getCell = (bank: number, row: number, col: number): MemoryCell => {
  if (!memoryMatrix[bank][row][col]) {
    const randomValues = crypto.getRandomValues(new Uint8Array(2));
    memoryMatrix[bank][row][col] = {
      bank,
      row,
      column: col,
      value: randomValues[0],
      charged: randomValues[1] > 127,
    };
  }
  return memoryMatrix[bank][row][col];
};
```

This reduces initial memory to ~32 KB and grows as cells are accessed.

---

## Conclusion

The current implementation has a fundamental mismatch between the address space (4 banks × 4096 rows × 1024 columns) and the physical storage (32×32 matrix). This creates confusion, address aliasing, and incorrect behavior.

**Recommended Solution**: Reduce the address space to 4 banks × 256 rows × 256 columns and create proper per-bank storage. This provides:
- ✅ Consistent addressing (no aliasing)
- ✅ Accurate visual representation
- ✅ Proper bank isolation
- ✅ Realistic refresh behavior
- ✅ Manageable memory footprint (~512 KB)
- ✅ All SDRAM concepts demonstrated

**Effort Estimate**: 
- Core refactoring: 8-12 hours
- Visual updates: 4-6 hours
- Testing and debugging: 6-8 hours
- **Total: 18-26 hours**

This is a significant refactoring but necessary for the simulator to be educationally accurate and functionally correct.
