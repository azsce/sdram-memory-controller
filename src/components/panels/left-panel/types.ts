/**
 * Shared types for left panel components
 * Note: These are component-specific types. Do not re-export types from @/src/lib/types
 */

/**
 * Data pattern preset for quick data selection
 */
export interface DataPattern {
  readonly label: string;
  readonly value: number;
}

/**
 * Memory operation handlers
 */
export interface MemoryOperationHandlers {
  readonly handleRead: () => void;
  readonly handleWrite: () => void;
  readonly handleQuickAddress: (addr: number) => void;
  readonly handleRandomAccess: () => void;
  readonly handleBurstRead: () => void;
}

/**
 * Memory selection state
 */
export interface MemorySelectionState {
  readonly selectedBank: number;
  readonly selectedRow: number;
  readonly selectedColumn: number;
  readonly selectedData: number;
}

/**
 * Memory selection setters
 */
export interface MemorySelectionSetters {
  readonly setSelectedBank: (bank: number) => void;
  readonly setSelectedRow: (row: number) => void;
  readonly setSelectedColumn: (column: number) => void;
  readonly setSelectedData: (data: number) => void;
}
