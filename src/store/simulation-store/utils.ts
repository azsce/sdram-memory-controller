import type { DecomposedAddress } from "@/src/lib/types";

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

export const decomposeAddress = (linearAddress: number): DecomposedAddress => ({
  bank: (linearAddress >> 24) & 0x3,
  row: (linearAddress >> 12) & 0xfff,
  column: linearAddress & 0x3ff,
  fullAddress: linearAddress,
});
