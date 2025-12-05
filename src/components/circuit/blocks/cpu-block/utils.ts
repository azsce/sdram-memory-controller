export function formatHex(value: number, length: number): string {
  return value.toString(16).padStart(length, "0").toUpperCase();
}

export function formatAddress(address: number): string {
  return `0x${formatHex(address, 8)}`;
}

export function formatProgramCounter(address: number): string {
  return `0x${formatHex(address & 0xffff, 4)}`;
}

export function formatDataValue(value: number): string {
  return `0x${formatHex(value, 2)}`;
}
