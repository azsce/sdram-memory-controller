/**
 * Shared constants for left panel components
 * Note: Component-specific constants should remain in their respective files
 */

// Memory configuration constants
export const MEMORY_CONFIG = {
  MAX_BANKS: 4,
  MAX_ROWS: 4095,
  MAX_COLUMNS: 1023,
  MAX_DATA_VALUE: 255,
  DEFAULT_DATA_VALUE: 0x55,
  BURST_READ_COUNT: 4,
  BURST_READ_DELAY_MS: 200,
} as const;

// Address bit shifts for decomposition
export const ADDRESS_SHIFTS = {
  BANK: 24,
  ROW: 12,
  COLUMN: 0,
} as const;
