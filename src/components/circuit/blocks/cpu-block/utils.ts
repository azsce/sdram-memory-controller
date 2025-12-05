export function formatHex(value: number, length: number): string {
  return value.toString(16).padStart(length, "0").toUpperCase();
}

/**
 * Format address in decomposed format: "B{bank}:R{row}:C{col}"
 * Masks address to 10 significant bits and shows bank, row, column
 */
export function formatAddress(address: number): string {
  const masked = address & 0x3ff; // Mask to 10 bits
  const bank = (masked >> 8) & 0x3; // Bits 9-8: Bank (0-3)
  const row = (masked >> 4) & 0xf; // Bits 7-4: Row (0-15)
  const col = masked & 0xf; // Bits 3-0: Column (0-15)
  return `B${String(bank)}:R${String(row)}:C${String(col)}`;
}

/**
 * Format address as 10-bit hexadecimal value
 * Masks address to 10 significant bits
 */
export function formatAddressHex(address: number): string {
  const masked = address & 0x3ff; // Mask to 10 bits
  return `0x${formatHex(masked, 3)}`;
}

export function formatProgramCounter(address: number): string {
  return `0x${formatHex(address & 0xffff, 4)}`;
}

export function formatDataValue(value: number): string {
  return `0x${formatHex(value, 2)}`;
}
