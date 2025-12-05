import { useCallback } from "react";
import type { DecomposedAddress } from "@/src/lib/types";
import { createAddress, generateRandomAddress, generateRandomByte } from "../utils";
import { MEMORY_CONFIG } from "../constants";

interface UseMemoryHandlersProps {
  readonly selectedBank: number;
  readonly selectedRow: number;
  readonly selectedColumn: number;
  readonly selectedData: number;
  readonly setSelectedBank: (bank: number) => void;
  readonly setSelectedRow: (row: number) => void;
  readonly setSelectedColumn: (column: number) => void;
  readonly initiateRead: (address: DecomposedAddress) => void;
  readonly initiateWrite: (address: DecomposedAddress, data: number) => void;
  readonly decomposeAddress: (addr: number) => DecomposedAddress;
}

export function useMemoryHandlers({
  selectedBank,
  selectedRow,
  selectedColumn,
  selectedData,
  setSelectedBank,
  setSelectedRow,
  setSelectedColumn,
  initiateRead,
  initiateWrite,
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

  const handleBurstRead = useCallback(() => {
    for (let i = 0; i < MEMORY_CONFIG.BURST_READ_COUNT; i++) {
      setTimeout(() => {
        handleRead();
      }, i * MEMORY_CONFIG.BURST_READ_DELAY_MS);
    }
  }, [handleRead]);

  return {
    handleRead,
    handleWrite,
    handleQuickAddress,
    handleRandomAccess,
    handleBurstRead,
  };
}
