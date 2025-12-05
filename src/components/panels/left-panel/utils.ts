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
 * Generates a random 32-bit address
 */
export function generateRandomAddress(): number {
  return Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]);
}

/**
 * Formats a number as a hex string with padding
 */
export function formatHex(value: number, padding: number): string {
  return value.toString(16).padStart(padding, "0").toUpperCase();
}
