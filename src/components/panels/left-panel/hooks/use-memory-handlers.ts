import { useCallback } from "react";
import type { DecomposedAddress } from "@/src/lib/types";
import { createAddress, generateRandomAddress, generateRandomByte } from "../utils";

interface UseMemoryHandlersProps {
  readonly selectedBank: number;
  readonly selectedRow: number;
  readonly selectedColumn: number;
  readonly selectedData: number;
  readonly selectedBurstLength: number;
  readonly setSelectedBank: (bank: number) => void;
  readonly setSelectedRow: (row: number) => void;
  readonly setSelectedColumn: (column: number) => void;
  readonly initiateRead: (address: DecomposedAddress) => void;
  readonly initiateWrite: (address: DecomposedAddress, data: number) => void;
  readonly initiateBurstRead: (address: DecomposedAddress, length: number) => { success: boolean; error?: string };
  readonly decomposeAddress: (addr: number) => DecomposedAddress;
}

export function useMemoryHandlers({
  selectedBank,
  selectedRow,
  selectedColumn,
  selectedData,
  selectedBurstLength,
  setSelectedBank,
  setSelectedRow,
  setSelectedColumn,
  initiateRead,
  initiateWrite,
  initiateBurstRead,
  decomposeAddress,
}: UseMemoryHandlersProps) {
  const handleRead = useCallback(() => {
    const address = createAddress(selectedBank, selectedRow, selectedColumn);
    initiateRead(address);
  }, [selectedBank, selectedRow, selectedColumn, initiateRead]);

  const handleWrite = useCallback(() => {
    const address = createAddress(selectedBank, selectedRow, selectedColumn);
    initiateWrite(address, selectedData);
  }, [selectedBank, selectedRow, selectedColumn, selectedData, initiateWrite]);

  const handleQuickAddress = useCallback(
    (addr: number) => {
      const decomposed = decomposeAddress(addr);
      setSelectedBank(decomposed.bank);
      setSelectedRow(decomposed.row);
      setSelectedColumn(decomposed.column);
    },
    [decomposeAddress, setSelectedBank, setSelectedRow, setSelectedColumn]
  );

  const handleRandomAccess = useCallback(() => {
    const addr = generateRandomAddress();
    const decomposed = decomposeAddress(addr);
    setSelectedBank(decomposed.bank);
    setSelectedRow(decomposed.row);
    setSelectedColumn(decomposed.column);
    const shouldRead = generateRandomByte() > 127;
    if (shouldRead) {
      initiateRead(decomposed);
    } else {
      const randomData = generateRandomByte();
      initiateWrite(decomposed, randomData);
    }
  }, [decomposeAddress, setSelectedBank, setSelectedRow, setSelectedColumn, initiateRead, initiateWrite]);

  /**
   * Handles burst read operation using the store's initiateBurstRead action.
   * Requirements: 16.11-16.17
   * - Uses selected address and burst length
   * - Validates burst fits within row boundary
   * - Handles refresh blocking for entire burst
   */
  const handleBurstRead = useCallback(() => {
    const address = createAddress(selectedBank, selectedRow, selectedColumn);
    initiateBurstRead(address, selectedBurstLength);
  }, [selectedBank, selectedRow, selectedColumn, selectedBurstLength, initiateBurstRead]);

  return {
    handleRead,
    handleWrite,
    handleQuickAddress,
    handleRandomAccess,
    handleBurstRead,
  };
}
