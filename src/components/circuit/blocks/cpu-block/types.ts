// Branded type for register index (0-7)
export type RegisterIndex = number & { readonly __brand: unique symbol };

// Branded type for register value (0-255)
export type RegisterValue = number & { readonly __brand: unique symbol };

export function createRegisterIndex(value: number): RegisterIndex {
  return value as RegisterIndex;
}

export function createRegisterValue(value: number): RegisterValue {
  return value as RegisterValue;
}
