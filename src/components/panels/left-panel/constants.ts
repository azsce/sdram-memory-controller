/**
 * Shared constants for left panel components
 * Note: Component-specific constants should remain in their respective files
 */

// Memory configuration constants
export const MEMORY_CONFIG = {
  MAX_BANKS: 4,
  MAX_ROWS: 15,
  MAX_COLUMNS: 15,
  MAX_DATA_VALUE: 255,
  DEFAULT_DATA_VALUE: 0x55,
  TOTAL_MEMORY_SIZE: 1024,
  BURST_READ_COUNT: 4,
  BURST_READ_DELAY_MS: 200,
} as const;

// Address bit shifts for decomposition
export const ADDRESS_SHIFTS = {
  BANK: 8,
  ROW: 4,
  COLUMN: 0,
} as const;

// Address bit masks for extraction
export const ADDRESS_MASKS = {
  BANK: 0x3,      // 2 bits (0b11)
  ROW: 0xF,       // 4 bits (0b1111)
  COLUMN: 0xF,    // 4 bits (0b1111)
  FULL: 0x3FF,    // 10 bits total (0b1111111111)
} as const;
