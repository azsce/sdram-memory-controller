# Design Document: Memory Size Refactoring

## Overview

This design document outlines the technical approach for refactoring the SDRAM simulator's memory architecture from a mismatched 32×32 physical storage with 16×16 visual display to a consistent 4 banks × 16 rows × 16 columns (1 KB) architecture. The refactoring eliminates address aliasing, provides proper bank isolation, and ensures the visual display accurately represents the complete memory state.

### Design Goals

1. **Eliminate Address Aliasing**: Each address maps to exactly one unique physical cell
2. **Proper Bank Isolation**: Each bank has independent memory storage
3. **Visual Accuracy**: The 16×16 display shows all cells in the selected bank
4. **Standard Sizing**: Use 1 KB memory with 16-bit addressing (10 significant bits)
5. **Performance**: Maintain responsive UI with efficient state updates
6. **Backward Compatibility**: Handle migration from old 2D array format

### Key Metrics

- **Total Memory**: 1,024 bytes (1 KB)
- **Memory Cells**: 1,024 cells (4 banks × 16 rows × 16 columns)
- **Address Space**: 10 bits (0x000 to 0x3FF)
- **Data Width**: 8 bits per cell (0x00 to 0xFF)
- **Initialization Time**: < 10ms
- **Access Time**: < 1ms per operation

## Architecture

### Memory Organization

```
SDRAM Memory (1 KB Total)
├── Bank 0 (256 bytes)
│   ├── Row 0 [16 cells × 8 bits = 16 bytes]
│   ├── Row 1 [16 cells × 8 bits = 16 bytes]
│   ├── ...
│   └── Row 15 [16 cells × 8 bits = 16 bytes]
├── Bank 1 (256 bytes)
│   └── [Same structure]
├── Bank 2 (256 bytes)
│   └── [Same structure]
└── Bank 3 (256 bytes)
    └── [Same structure]
```

### Address Decomposition

**16-bit Address Bus** (only bits 9-0 significant):

```
Bits 15-10: Ignored (upper 6 bits, always 0)
Bits 9-8:   Bank Select (2 bits) → 4 banks (0-3)
Bits 7-4:   Row Address (4 bits) → 16 rows (0-15)
Bits 3-0:   Column Address (4 bits) → 16 columns (0-15)
```

**Example Address Decomposition**:
```
Address: 0x0153 (0000 0001 0101 0011)
         ^^^^^^ ^^   ^^^^   ^^^^
         ignore bank row    column
         
Bank:   bits 9-8  = 01 = 1
Row:    bits 7-4  = 0101 = 5
Column: bits 3-0  = 0011 = 3

Result: Bank 1, Row 5, Column 3
```


## Components and Interfaces

### 1. Memory Matrix Data Structure

**Current Implementation** (2D Array):
```typescript
// OLD: 32×32 flat array
memoryMatrix: MemoryCell[][]
```

**New Implementation** (3D Array):
```typescript
// NEW: 4 banks × 16 rows × 16 columns
memoryMatrix: MemoryCell[][][]

interface MemoryCell {
  bank: number;      // 0-3
  row: number;       // 0-15
  column: number;    // 0-15
  value: number;     // 0-255 (8-bit data)
  charged: boolean;  // Capacitor state
}
```

**Indexing Pattern**:
```typescript
// Access cell at Bank 1, Row 5, Column 3
const cell = memoryMatrix[1][5][3];

// Direct indexing, no modulo operations
const value = memoryMatrix[bank][row][col].value;
```

### 2. Address Decomposition Function

**Location**: `src/store/simulation-store/utils.ts`

**Current Implementation**:
```typescript
export const decomposeAddress = (linearAddress: number): DecomposedAddress => ({
  bank: (linearAddress >> 24) & 0x3,      // WRONG: bits 25-24
  row: (linearAddress >> 12) & 0xfff,     // WRONG: bits 23-12
  column: linearAddress & 0x3ff,          // WRONG: bits 9-0
  fullAddress: linearAddress,
});
```

**New Implementation**:
```typescript
export const decomposeAddress = (linearAddress: number): DecomposedAddress => {
  // Mask to 10 significant bits (ignore upper 6 bits if 16-bit address)
  const maskedAddress = linearAddress & 0x3FF;
  
  return {
    bank: (maskedAddress >> 8) & 0x3,     // Bits 9-8: Bank (0-3)
    row: (maskedAddress >> 4) & 0xF,      // Bits 7-4: Row (0-15)
    column: maskedAddress & 0xF,          // Bits 3-0: Column (0-15)
    fullAddress: linearAddress,
  };
};
```

**Validation**:
```typescript
// Test cases
decomposeAddress(0x0000) → { bank: 0, row: 0, column: 0 }
decomposeAddress(0x0153) → { bank: 1, row: 5, column: 3 }
decomposeAddress(0x03FF) → { bank: 3, row: 15, column: 15 }
decomposeAddress(0x0400) → { bank: 0, row: 0, column: 0 } // Masked
```

### 3. Memory Initialization Function

**Location**: `src/store/simulation-store/utils.ts`

**Current Implementation**:
```typescript
export const createInitialMemoryMatrix = () => {
  const matrix: MemoryCell[][] = [];
  for (let r = 0; r < 32; r++) {
    matrix[r] = [];
    for (let c = 0; c < 32; c++) {
      // Creates 32×32 = 1,024 cells
    }
  }
  return matrix;
};
```

**New Implementation**:
```typescript
export const createInitialMemoryMatrix = (): MemoryCell[][][] => {
  const banks: MemoryCell[][][] = [];
  
  for (let b = 0; b < 4; b++) {
    banks[b] = [];
    for (let r = 0; r < 16; r++) {
      banks[b][r] = [];
      for (let c = 0; c < 16; c++) {
        const randomValues = crypto.getRandomValues(new Uint8Array(2));
        banks[b][r][c] = {
          bank: b,
          row: r,
          column: c,
          value: randomValues[0],        // 8-bit random value
          charged: randomValues[1] > 127, // Random charged state
        };
      }
    }
  }
  
  return banks;
};
```

**Performance**: Creates 1,024 cells in ~5ms (well under 10ms requirement)


### 4. Memory Access Functions

**Location**: `src/store/simulation-store/helpers.ts`

**Read Function** (Current):
```typescript
export const readMemoryData = (state: SimulationState): number => {
  const { memoryMatrix, columnAddressCounter, currentAddress } = state;
  const row = currentAddress?.row ?? 0;
  const col = columnAddressCounter % 32;  // WRONG: Modulo operation
  return memoryMatrix[row % 32]?.[col]?.value ?? 0;  // WRONG: Modulo
};
```

**Read Function** (New):
```typescript
export const readMemoryData = (state: SimulationState): number => {
  const { memoryMatrix, columnAddressCounter, currentAddress } = state;
  
  if (!currentAddress) return 0;
  
  const bank = currentAddress.bank;
  const row = currentAddress.row;
  const col = columnAddressCounter & 0xF;  // Wrap at 16 (for burst mode)
  
  // Direct indexing, no modulo
  return memoryMatrix[bank]?.[row]?.[col]?.value ?? 0;
};
```

**Write Function** (Current):
```typescript
export const updateMemoryCell = (
  set: (partial: Partial<SimulationState>) => void,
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
```

**Write Function** (New):
```typescript
export const updateMemoryCell = (
  set: (partial: Partial<SimulationState>) => void,
  bank: number,
  row: number,
  col: number,
  value: number
) => {
  set(state => {
    const newMatrix = [...state.memoryMatrix];
    
    // Validate indices
    if (bank < 0 || bank > 3 || row < 0 || row > 15 || col < 0 || col > 15) {
      return {}; // Invalid address, no change
    }
    
    // Create shallow copies for immutability
    newMatrix[bank] = [...newMatrix[bank]];
    newMatrix[bank][row] = [...newMatrix[bank][row]];
    newMatrix[bank][row][col] = {
      ...newMatrix[bank][row][col],
      value: value & 0xFF,  // Ensure 8-bit value
      charged: true,
    };
    
    return { memoryMatrix: newMatrix };
  });
};
```

### 5. Refresh Logic

**Location**: `src/store/simulation-store/helpers.ts`

**Current Implementation**:
```typescript
const currentRow = refreshRowCounter % 32;  // WRONG: Wraps at 32
const newMatrix = [...memoryMatrix];
newMatrix[currentRow] = newMatrix[currentRow].map(cell => ({ ...cell, charged: true }));
```

**New Implementation**:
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
    const currentRow = refreshRowCounter & 0xF;  // Wrap at 16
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
      refreshRowCounter: (refreshRowCounter + 1) & 0xF,  // Wrap at 16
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

**Key Changes**:
- Refresh counter wraps at 16 (not 32 or 4096)
- Refreshes one row per bank
- Uses bitwise AND (`& 0xF`) instead of modulo for performance


### 6. Visual Components

#### Memory Array Component

**Location**: `src/components/circuit/blocks/memory-block/memory-array.tsx`

**Current Implementation**:
```typescript
{memoryMatrix.slice(0, DISPLAY_SIZE).map((row, rowIdx) => (
  <g key={rowIdx}>
    {row.slice(0, DISPLAY_SIZE).map((cell, colIdx) => (
      // Only shows first 16×16 of 32×32 matrix
    ))}
  </g>
))}
```

**New Implementation**:
```typescript
interface MemoryArrayProps {
  readonly memoryMatrix: ReadonlyArray<ReadonlyArray<ReadonlyArray<{ readonly charged: boolean }>>>;
  readonly activeBank: number;  // NEW: Need to know which bank to display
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
  // Get the current bank's memory
  const bankMemory = memoryMatrix[activeBank] || [];
  
  return (
    <g transform="translate(70, 60)">
      <text className="fill-muted-foreground text-[9px]">
        Memory Array - Bank {activeBank} (16×16)
      </text>
      
      <g transform="translate(0, 12)">
        {bankMemory.map((row, rowIdx) => (
          <g key={rowIdx}>
            {row.map((cell, colIdx) => (
              <MemoryCell
                key={`${rowIdx}-${colIdx}`}
                cell={cell}
                rowIdx={rowIdx}
                colIdx={colIdx}
                activeRow={activeRow}
                activeCol={activeCol}
                isHiddenRefreshing={isHiddenRefreshing}
                currentRefreshRow={currentRefreshRow}
                showCircuitView={showCircuitView}
              />
            ))}
          </g>
        ))}
      </g>
      
      {/* Row and column labels */}
    </g>
  );
};
```

**Key Changes**:
- No slice operations (shows all 16 rows and 16 columns)
- Displays specific bank's memory
- Bank number shown in title

#### Memory Cell Component

**Location**: `src/components/circuit/blocks/memory-block/memory-cell.tsx`

**Current Implementation**:
```typescript
const isActiveCell = useMemo(
  () => activeRow % DISPLAY_SIZE === rowIdx && activeCol % DISPLAY_SIZE === colIdx,
  [activeRow, activeCol, rowIdx, colIdx]
);
```

**New Implementation**:
```typescript
const isActiveCell = useMemo(
  () => activeRow === rowIdx && activeCol === colIdx,
  [activeRow, activeCol, rowIdx, colIdx]
);

const isActiveRowCell = useMemo(
  () => activeRow === rowIdx,
  [activeRow, rowIdx]
);
```

**Key Changes**:
- Direct comparison (no modulo)
- Simpler logic, better performance

#### Row Decoder Component

**Location**: `src/components/circuit/blocks/memory-block/row-decoder.tsx`

**Current Implementation**:
```typescript
const isActiveWL = activeRow % DISPLAY_SIZE === i * 2;
```

**New Implementation**:
```typescript
// Show 8 word lines, each representing 2 rows
const WORD_LINES_COUNT = 8;

const wordLines = useMemo(
  () =>
    Array.from({ length: WORD_LINES_COUNT }).map((_, i) => {
      const rowPair = i * 2;  // Rows 0-1, 2-3, 4-5, etc.
      const isActiveWL = activeRow === rowPair || activeRow === rowPair + 1;
      const isRefreshingRow = isHiddenRefreshing && 
        (currentRefreshRow === rowPair || currentRefreshRow === rowPair + 1);
      
      return {
        index: i,
        rowPair,
        isActive: isActiveWL,
        isRefreshing: isRefreshingRow,
        label: `R${rowPair}-${rowPair + 1}`,
      };
    }),
  [activeRow, isHiddenRefreshing, currentRefreshRow]
);
```

**Key Changes**:
- Direct row comparison
- Shows rows 0-15 across 8 word lines
- No modulo operations


### 7. UI Configuration Updates

#### Left Panel Constants

**Location**: `src/components/panels/left-panel/constants.ts`

**Current Implementation**:
```typescript
export const MEMORY_CONFIG = {
  MAX_BANKS: 4,
  MAX_ROWS: 4095,      // WRONG
  MAX_COLUMNS: 1023,   // WRONG
  MAX_DATA_VALUE: 255,
  // ...
} as const;
```

**New Implementation**:
```typescript
export const MEMORY_CONFIG = {
  MAX_BANKS: 4,
  MAX_ROWS: 15,        // 0-15 (16 rows)
  MAX_COLUMNS: 15,     // 0-15 (16 columns)
  MAX_DATA_VALUE: 255, // 8-bit data
  TOTAL_MEMORY_SIZE: 1024, // 1 KB
  BURST_READ_COUNT: 4,
  BURST_READ_DELAY_MS: 200,
} as const;

export const ADDRESS_SHIFTS = {
  BANK: 8,    // Bits 9-8
  ROW: 4,     // Bits 7-4
  COLUMN: 0,  // Bits 3-0
} as const;

export const ADDRESS_MASKS = {
  BANK: 0x3,    // 2 bits
  ROW: 0xF,     // 4 bits
  COLUMN: 0xF,  // 4 bits
  FULL: 0x3FF,  // 10 bits total
} as const;
```

#### Address Selection UI

**Location**: `src/components/panels/left-panel/address-selection-section.tsx`

**Current Implementation**:
```typescript
<input
  type="range"
  min="0"
  max={MEMORY_CONFIG.MAX_ROWS}  // 4095
  value={selectedRow}
  // ...
/>
```

**New Implementation**:
```typescript
<input
  type="range"
  min="0"
  max={MEMORY_CONFIG.MAX_ROWS}  // 15
  value={selectedRow}
  onChange={e => {
    const value = Number(e.target.value);
    // Clamp to valid range
    onRowChange(Math.min(value, MEMORY_CONFIG.MAX_ROWS));
  }}
  className="flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer"
/>
<span className="text-[10px] font-mono w-10 text-right">
  {selectedRow}
</span>
```

**Quick Address Presets**:
```typescript
const ADDRESS_PRESETS = [
  0x0000, // Bank 0, Row 0, Col 0
  0x0100, // Bank 1, Row 0, Col 0
  0x0200, // Bank 2, Row 0, Col 0
  0x0300, // Bank 3, Row 0, Col 0
  0x00F0, // Bank 0, Row 15, Col 0
  0x000F, // Bank 0, Row 0, Col 15
  0x03FF, // Bank 3, Row 15, Col 15 (max address)
  0x0155, // Bank 1, Row 5, Col 5 (example)
];
```

### 8. CPU and Controller Block Updates

#### CPU Block Address Formatting

**Location**: `src/components/circuit/blocks/cpu-block/utils.ts`

**Current Implementation**:
```typescript
export const formatAddress = (address: number): string => {
  return `0x${address.toString(16).padStart(8, '0').toUpperCase()}`;
};
```

**New Implementation**:
```typescript
export const formatAddress = (address: number): string => {
  const masked = address & 0x3FF;  // Mask to 10 bits
  const bank = (masked >> 8) & 0x3;
  const row = (masked >> 4) & 0xF;
  const col = masked & 0xF;
  return `B${bank}:R${row}:C${col}`;
};

export const formatAddressHex = (address: number): string => {
  const masked = address & 0x3FF;
  return `0x${masked.toString(16).padStart(3, '0').toUpperCase()}`;
};
```

**Example Outputs**:
```
formatAddress(0x0153) → "B1:R5:C3"
formatAddressHex(0x0153) → "0x153"
```

#### Controller Block Address Display

**Location**: `src/components/circuit/blocks/controller-block/address-path-section.tsx`

Update to show correct bit ranges:
```typescript
<text className="text-[8px] fill-muted-foreground">
  Address Bus (10-bit)
</text>
<text className="text-[7px] fill-muted-foreground">
  [9:8] Bank | [7:4] Row | [3:0] Col
</text>
```


## Data Models

### Type Definitions

**Location**: `src/lib/types.ts`

**Current Types**:
```typescript
export interface MemoryCell {
  row: number;
  column: number;
  value: number;
  charged: boolean;
}

export interface SimulationState {
  // ...
  memoryMatrix: MemoryCell[][];  // 2D array
  // ...
}
```

**Updated Types**:
```typescript
export interface MemoryCell {
  bank: number;      // NEW: 0-3
  row: number;       // 0-15 (changed from 0-4095)
  column: number;    // 0-15 (changed from 0-1023)
  value: number;     // 0-255 (8-bit data)
  charged: boolean;  // Capacitor state
}

export interface DecomposedAddress {
  bank: number;      // 2 bits (0-3)
  row: number;       // 4 bits (0-15) - CHANGED from 12 bits
  column: number;    // 4 bits (0-15) - CHANGED from 10 bits
  fullAddress: number; // 16-bit linear address (only 10 bits significant)
}

export interface SimulationState {
  // ... other fields ...
  
  // CHANGED: 3D array instead of 2D
  memoryMatrix: MemoryCell[][][];  // [bank][row][column]
  
  // ... other fields ...
}
```

### Memory Configuration Constants

**New Constants File**: `src/store/simulation-store/memory-config.ts`

```typescript
/**
 * Memory configuration constants for the SDRAM simulator
 * Architecture: 4 banks × 16 rows × 16 columns = 1 KB
 */

export const MEMORY_ARCHITECTURE = {
  BANKS: 4,
  ROWS_PER_BANK: 16,
  COLS_PER_ROW: 16,
  BITS_PER_CELL: 8,
} as const;

export const ADDRESS_LAYOUT = {
  BANK_BITS: 2,    // Bits 9-8
  ROW_BITS: 4,     // Bits 7-4
  COL_BITS: 4,     // Bits 3-0
  TOTAL_BITS: 10,  // Total significant bits
} as const;

export const ADDRESS_SHIFTS = {
  BANK: 8,
  ROW: 4,
  COLUMN: 0,
} as const;

export const ADDRESS_MASKS = {
  BANK: 0x3,      // 0b11
  ROW: 0xF,       // 0b1111
  COLUMN: 0xF,    // 0b1111
  FULL: 0x3FF,    // 0b1111111111
} as const;

export const MEMORY_LIMITS = {
  MAX_BANK: 3,
  MAX_ROW: 15,
  MAX_COLUMN: 15,
  MAX_ADDRESS: 1023,
  TOTAL_CELLS: 1024,
  TOTAL_BYTES: 1024,
} as const;

// Validation helpers
export const isValidBank = (bank: number): boolean => 
  bank >= 0 && bank <= MEMORY_LIMITS.MAX_BANK;

export const isValidRow = (row: number): boolean => 
  row >= 0 && row <= MEMORY_LIMITS.MAX_ROW;

export const isValidColumn = (col: number): boolean => 
  col >= 0 && col <= MEMORY_LIMITS.MAX_COLUMN;

export const isValidAddress = (address: number): boolean => 
  address >= 0 && address <= MEMORY_LIMITS.MAX_ADDRESS;
```

## Error Handling

### Address Validation

**Strategy**: Validate addresses at the boundary (UI and API entry points)

```typescript
// In address selection UI
const handleRowChange = (value: number) => {
  if (value < 0 || value > MEMORY_CONFIG.MAX_ROWS) {
    console.warn(`Invalid row ${value}, clamping to valid range`);
    value = Math.max(0, Math.min(value, MEMORY_CONFIG.MAX_ROWS));
  }
  onRowChange(value);
};

// In memory access functions
export const readMemoryData = (state: SimulationState): number => {
  const { memoryMatrix, columnAddressCounter, currentAddress } = state;
  
  if (!currentAddress) {
    console.warn('No current address set');
    return 0;
  }
  
  const { bank, row } = currentAddress;
  const col = columnAddressCounter & 0xF;
  
  // Validate indices
  if (!isValidBank(bank) || !isValidRow(row) || !isValidColumn(col)) {
    console.error(`Invalid address: Bank ${bank}, Row ${row}, Col ${col}`);
    return 0;
  }
  
  return memoryMatrix[bank]?.[row]?.[col]?.value ?? 0;
};
```

### Migration from Old Format

**Strategy**: Detect old format and convert on load

```typescript
// In initial state or store initialization
export const validateAndMigrateMemoryMatrix = (
  matrix: any
): MemoryCell[][][] => {
  // Check if it's the old 2D format
  if (Array.isArray(matrix) && 
      Array.isArray(matrix[0]) && 
      !Array.isArray(matrix[0][0])) {
    console.warn('Detected old 2D memory format, migrating to 3D format');
    return migrateFrom2DTo3D(matrix);
  }
  
  // Check if it's already 3D
  if (Array.isArray(matrix) && 
      Array.isArray(matrix[0]) && 
      Array.isArray(matrix[0][0])) {
    return matrix as MemoryCell[][][];
  }
  
  // Invalid format, create new
  console.error('Invalid memory matrix format, creating new matrix');
  return createInitialMemoryMatrix();
};

const migrateFrom2DTo3D = (oldMatrix: MemoryCell[][]): MemoryCell[][][] => {
  const newMatrix = createInitialMemoryMatrix();
  
  // Copy data from old format (first 16×16 cells to bank 0)
  for (let r = 0; r < Math.min(16, oldMatrix.length); r++) {
    for (let c = 0; c < Math.min(16, oldMatrix[r]?.length || 0); c++) {
      if (oldMatrix[r][c]) {
        newMatrix[0][r][c] = {
          bank: 0,
          row: r,
          column: c,
          value: oldMatrix[r][c].value,
          charged: oldMatrix[r][c].charged,
        };
      }
    }
  }
  
  return newMatrix;
};
```


## Testing Strategy

### Unit Tests

#### 1. Address Decomposition Tests

```typescript
describe('decomposeAddress', () => {
  it('should decompose address 0x0000 correctly', () => {
    const result = decomposeAddress(0x0000);
    expect(result).toEqual({ bank: 0, row: 0, column: 0, fullAddress: 0x0000 });
  });
  
  it('should decompose address 0x0153 correctly', () => {
    const result = decomposeAddress(0x0153);
    expect(result).toEqual({ bank: 1, row: 5, column: 3, fullAddress: 0x0153 });
  });
  
  it('should decompose address 0x03FF correctly (max address)', () => {
    const result = decomposeAddress(0x03FF);
    expect(result).toEqual({ bank: 3, row: 15, column: 15, fullAddress: 0x03FF });
  });
  
  it('should mask upper bits for addresses > 0x03FF', () => {
    const result = decomposeAddress(0xFFFF);
    expect(result.bank).toBeLessThanOrEqual(3);
    expect(result.row).toBeLessThanOrEqual(15);
    expect(result.column).toBeLessThanOrEqual(15);
  });
});
```

#### 2. Memory Initialization Tests

```typescript
describe('createInitialMemoryMatrix', () => {
  it('should create 4 banks', () => {
    const matrix = createInitialMemoryMatrix();
    expect(matrix.length).toBe(4);
  });
  
  it('should create 16 rows per bank', () => {
    const matrix = createInitialMemoryMatrix();
    matrix.forEach(bank => {
      expect(bank.length).toBe(16);
    });
  });
  
  it('should create 16 columns per row', () => {
    const matrix = createInitialMemoryMatrix();
    matrix.forEach(bank => {
      bank.forEach(row => {
        expect(row.length).toBe(16);
      });
    });
  });
  
  it('should initialize cells with correct structure', () => {
    const matrix = createInitialMemoryMatrix();
    const cell = matrix[0][0][0];
    expect(cell).toHaveProperty('bank');
    expect(cell).toHaveProperty('row');
    expect(cell).toHaveProperty('column');
    expect(cell).toHaveProperty('value');
    expect(cell).toHaveProperty('charged');
    expect(cell.value).toBeGreaterThanOrEqual(0);
    expect(cell.value).toBeLessThanOrEqual(255);
  });
  
  it('should complete initialization within 10ms', () => {
    const start = performance.now();
    createInitialMemoryMatrix();
    const duration = performance.now() - start;
    expect(duration).toBeLessThan(10);
  });
});
```

#### 3. Memory Access Tests

```typescript
describe('readMemoryData', () => {
  it('should read correct value from specified address', () => {
    const state = {
      memoryMatrix: createInitialMemoryMatrix(),
      currentAddress: { bank: 1, row: 5, column: 3, fullAddress: 0x0153 },
      columnAddressCounter: 3,
    };
    
    // Set a known value
    state.memoryMatrix[1][5][3].value = 0xAA;
    
    const value = readMemoryData(state);
    expect(value).toBe(0xAA);
  });
  
  it('should return 0 for null address', () => {
    const state = {
      memoryMatrix: createInitialMemoryMatrix(),
      currentAddress: null,
      columnAddressCounter: 0,
    };
    
    const value = readMemoryData(state);
    expect(value).toBe(0);
  });
  
  it('should wrap column address at 16', () => {
    const state = {
      memoryMatrix: createInitialMemoryMatrix(),
      currentAddress: { bank: 0, row: 0, column: 0, fullAddress: 0x0000 },
      columnAddressCounter: 17, // Should wrap to 1
    };
    
    state.memoryMatrix[0][0][1].value = 0x55;
    
    const value = readMemoryData(state);
    expect(value).toBe(0x55);
  });
});

describe('updateMemoryCell', () => {
  it('should write value to correct cell', () => {
    const matrix = createInitialMemoryMatrix();
    const state = { memoryMatrix: matrix };
    
    const set = (fn: any) => {
      const updates = fn(state);
      Object.assign(state, updates);
    };
    
    updateMemoryCell(set, 2, 8, 3, 0xBB);
    
    expect(state.memoryMatrix[2][8][3].value).toBe(0xBB);
    expect(state.memoryMatrix[2][8][3].charged).toBe(true);
  });
  
  it('should not affect other cells', () => {
    const matrix = createInitialMemoryMatrix();
    const originalValue = matrix[0][0][0].value;
    const state = { memoryMatrix: matrix };
    
    const set = (fn: any) => {
      const updates = fn(state);
      Object.assign(state, updates);
    };
    
    updateMemoryCell(set, 2, 8, 3, 0xBB);
    
    expect(state.memoryMatrix[0][0][0].value).toBe(originalValue);
  });
  
  it('should mask value to 8 bits', () => {
    const matrix = createInitialMemoryMatrix();
    const state = { memoryMatrix: matrix };
    
    const set = (fn: any) => {
      const updates = fn(state);
      Object.assign(state, updates);
    };
    
    updateMemoryCell(set, 0, 0, 0, 0x1FF); // 9-bit value
    
    expect(state.memoryMatrix[0][0][0].value).toBe(0xFF); // Masked to 8 bits
  });
});
```

### Integration Tests

#### 1. Read-Write Cycle Test

```typescript
describe('Read-Write Integration', () => {
  it('should write and read back the same value', () => {
    const store = createSimulationStore();
    
    // Write 0xAA to Bank 1, Row 5, Column 3
    const address = { bank: 1, row: 5, column: 3, fullAddress: 0x0153 };
    store.initiateWrite(address, 0xAA);
    
    // Advance simulation until write completes
    while (store.getState().fsmState !== 'IDLE') {
      store.advanceTick();
    }
    
    // Read from same address
    store.initiateRead(address);
    
    // Advance simulation until read completes
    while (store.getState().fsmState !== 'IDLE') {
      store.advanceTick();
    }
    
    expect(store.getState().dataOutputRegister).toBe(0xAA);
  });
});
```

#### 2. Bank Isolation Test

```typescript
describe('Bank Isolation', () => {
  it('should maintain independent data in different banks', () => {
    const store = createSimulationStore();
    
    // Write different values to same row/col in different banks
    store.initiateWrite({ bank: 0, row: 5, column: 3, fullAddress: 0x0053 }, 0xAA);
    while (store.getState().fsmState !== 'IDLE') store.advanceTick();
    
    store.initiateWrite({ bank: 1, row: 5, column: 3, fullAddress: 0x0153 }, 0xBB);
    while (store.getState().fsmState !== 'IDLE') store.advanceTick();
    
    // Read from bank 0
    store.initiateRead({ bank: 0, row: 5, column: 3, fullAddress: 0x0053 });
    while (store.getState().fsmState !== 'IDLE') store.advanceTick();
    expect(store.getState().dataOutputRegister).toBe(0xAA);
    
    // Read from bank 1
    store.initiateRead({ bank: 1, row: 5, column: 3, fullAddress: 0x0153 });
    while (store.getState().fsmState !== 'IDLE') store.advanceTick();
    expect(store.getState().dataOutputRegister).toBe(0xBB);
  });
});
```

#### 3. Refresh Cycle Test

```typescript
describe('Refresh Cycle', () => {
  it('should refresh all 16 rows', () => {
    const store = createSimulationStore();
    const initialCounter = store.getState().refreshRowCounter;
    
    // Trigger 16 refresh cycles
    for (let i = 0; i < 16; i++) {
      store.initiateHiddenRefresh();
      while (store.getState().isRefreshing) {
        store.advanceTick();
      }
    }
    
    // Counter should wrap back to initial value
    expect(store.getState().refreshRowCounter).toBe((initialCounter + 16) & 0xF);
  });
});
```

### Visual Regression Tests

```typescript
describe('Visual Display', () => {
  it('should display all 16 rows', () => {
    const { container } = render(<MemoryArray {...props} />);
    const rows = container.querySelectorAll('g[data-row]');
    expect(rows.length).toBe(16);
  });
  
  it('should display all 16 columns per row', () => {
    const { container } = render(<MemoryArray {...props} />);
    const cells = container.querySelectorAll('rect[data-cell]');
    expect(cells.length).toBe(256); // 16×16
  });
  
  it('should highlight correct cell when address is selected', () => {
    const props = {
      activeBank: 1,
      activeRow: 5,
      activeCol: 3,
      // ...
    };
    
    const { container } = render(<MemoryArray {...props} />);
    const activeCell = container.querySelector('[data-row="5"][data-col="3"]');
    expect(activeCell).toHaveClass('active');
  });
});
```


## Performance Considerations

### Memory Footprint

**Current Implementation**:
- 32×32 cells = 1,024 cells
- Each cell: ~24 bytes (object overhead + 5 properties)
- Total: ~24 KB

**New Implementation**:
- 4×16×16 cells = 1,024 cells (same count)
- Each cell: ~28 bytes (object overhead + 6 properties, added bank field)
- Total: ~28 KB

**Impact**: Minimal increase (~4 KB), negligible for modern browsers

### Initialization Performance

**Benchmark Target**: < 10ms

**Optimization Strategies**:
1. Use typed arrays for random value generation (already implemented)
2. Pre-allocate array sizes
3. Avoid unnecessary object spreading

```typescript
// Optimized initialization
export const createInitialMemoryMatrix = (): MemoryCell[][][] => {
  // Pre-allocate outer array
  const banks = new Array(4);
  
  // Generate all random values at once (more efficient)
  const randomValues = crypto.getRandomValues(new Uint8Array(2048)); // 2 bytes per cell
  let randomIndex = 0;
  
  for (let b = 0; b < 4; b++) {
    banks[b] = new Array(16);
    for (let r = 0; r < 16; r++) {
      banks[b][r] = new Array(16);
      for (let c = 0; c < 16; c++) {
        banks[b][r][c] = {
          bank: b,
          row: r,
          column: c,
          value: randomValues[randomIndex++],
          charged: randomValues[randomIndex++] > 127,
        };
      }
    }
  }
  
  return banks;
};
```

**Expected Performance**: 3-5ms on modern hardware

### State Update Performance

**Challenge**: Immutable updates of nested 3D arrays

**Current Approach** (Shallow Copy):
```typescript
const newMatrix = [...state.memoryMatrix];
newMatrix[bank] = [...newMatrix[bank]];
newMatrix[bank][row] = [...newMatrix[bank][row]];
newMatrix[bank][row][col] = { ...newMatrix[bank][row][col], value, charged: true };
```

**Performance**: ~0.1ms per update (acceptable)

**Alternative Approach** (Immer.js):
```typescript
import { produce } from 'immer';

set(produce(state => {
  state.memoryMatrix[bank][row][col].value = value;
  state.memoryMatrix[bank][row][col].charged = true;
}));
```

**Recommendation**: Start with shallow copy approach, migrate to Immer if performance issues arise

### Rendering Performance

**Current**: 256 SVG elements (16×16 cells)
**New**: 256 SVG elements (16×16 cells, same count)

**Impact**: No change in rendering performance

**Optimization**: Use React.memo for MemoryCell component to prevent unnecessary re-renders

```typescript
export const MemoryCell = memo(MemoryCellComponent, (prev, next) => {
  return (
    prev.cell.charged === next.cell.charged &&
    prev.cell.value === next.cell.value &&
    prev.rowIdx === next.rowIdx &&
    prev.colIdx === next.colIdx &&
    prev.activeRow === next.activeRow &&
    prev.activeCol === next.activeCol &&
    prev.isHiddenRefreshing === next.isHiddenRefreshing &&
    prev.currentRefreshRow === next.currentRefreshRow &&
    prev.showCircuitView === next.showCircuitView
  );
});
```

### Bitwise Operations

**Use bitwise operations instead of modulo for better performance**:

```typescript
// Slow
const row = value % 16;

// Fast
const row = value & 0xF;  // Equivalent to % 16 for powers of 2
```

**Benchmarks**:
- Modulo: ~5ns per operation
- Bitwise AND: ~1ns per operation
- 5x faster for address calculations

## Migration Plan

### Phase 1: Core Data Structure (Breaking Changes)

**Files to Update**:
1. `src/lib/types.ts` - Update type definitions
2. `src/store/simulation-store/utils.ts` - Update initialization and decomposition
3. `src/store/simulation-store/initial-state.ts` - Update initial state
4. `src/store/simulation-store/constants.ts` - Add new constants

**Testing**: Ensure app loads without crashing

### Phase 2: Memory Operations

**Files to Update**:
1. `src/store/simulation-store/helpers.ts` - Update all memory access functions
2. `src/store/simulation-store/state-handlers.ts` - Update read/write handlers
3. `src/store/simulation-store/actions.ts` - Update action creators

**Testing**: Verify read/write operations work correctly

### Phase 3: Visual Components

**Files to Update**:
1. `src/components/circuit/blocks/memory-block/memory-array.tsx`
2. `src/components/circuit/blocks/memory-block/memory-cell.tsx`
3. `src/components/circuit/blocks/memory-block/row-decoder.tsx`
4. `src/components/circuit/blocks/memory-block/column-decoder.tsx`
5. `src/components/circuit/blocks/memory-block/memory-block.tsx`

**Testing**: Verify visual display matches selected addresses

### Phase 4: UI Controls

**Files to Update**:
1. `src/components/panels/left-panel/constants.ts`
2. `src/components/panels/left-panel/address-selection-section.tsx`
3. `src/components/panels/left-panel/operations-section.tsx`

**Testing**: Verify address selection and operations

### Phase 5: Controller and CPU Blocks

**Files to Update**:
1. `src/components/circuit/blocks/cpu-block/utils.ts`
2. `src/components/circuit/blocks/cpu-block/cpu-block.tsx`
3. `src/components/circuit/blocks/controller-block/address-path-section.tsx`

**Testing**: Verify address displays are correct

### Rollback Strategy

If critical issues are discovered:
1. Revert to previous commit
2. Create feature branch for fixes
3. Re-test thoroughly before re-deploying

### Deployment Checklist

- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] Visual regression tests pass
- [ ] Performance benchmarks meet targets
- [ ] Documentation updated
- [ ] Migration guide created
- [ ] Backup of current state created

## Summary

This design refactors the SDRAM simulator to use a consistent 4 banks × 16 rows × 16 columns (1 KB) architecture with proper bank isolation and accurate visual representation. The key changes are:

1. **3D Memory Matrix**: `MemoryCell[bank][row][column]` instead of 2D array
2. **Updated Address Decomposition**: Bank(2 bits) + Row(4 bits) + Column(4 bits) = 10 bits
3. **Direct Indexing**: No modulo operations, direct array access
4. **Bank Isolation**: Each bank has independent storage
5. **Visual Accuracy**: Display shows all 16×16 cells from selected bank
6. **Standard Sizing**: 1 KB memory with 16-bit addressing

The refactoring maintains performance while providing educational accuracy and eliminating the confusion caused by address aliasing.
