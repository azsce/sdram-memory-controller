import type { DecomposedAddress } from "@/src/lib/types";
import { ADDRESS_SHIFTS } from "./constants";

/**
 * Shared utility functions for left panel components
 * Note: Component-specific utilities should remain in their respective files
 */

/**
 * Creates a decomposed address from bank, row, and column values
 */
export function createAddress(bank: number, row: number, column: number): DecomposedAddress {
  return {
    bank,
    row,
    column,
    fullAddress: (bank << ADDRESS_SHIFTS.BANK) | (row << ADDRESS_SHIFTS.ROW) | column,
  };
}

/**
 * Generates a random byte value (0-255)
 */
export function generateRandomByte(): number {
  return crypto.getRandomValues(new Uint8Array(1))[0];
}

/**
 * Generates a random address within valid range (0-1023)
 */
export function generateRandomAddress(): number {
  // Generate random value and mask to 10 bits (0x3FF = 1023)
  return crypto.getRandomValues(new Uint16Array(1))[0] & 0x3FF;
}

/**
 * Formats a number as a hex string with padding
 */
export function formatHex(value: number, padding: number): string {
  return value.toString(16).padStart(padding, "0").toUpperCase();
}
