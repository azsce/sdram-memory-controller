import type { DecomposedAddress } from "@/src/lib/types";
import { useMemorySelection } from "./hooks/use-memory-selection";
import { useMemoryHandlers } from "./hooks/use-memory-handlers";

interface UseMemoryOperationsProps {
  readonly initiateRead: (address: DecomposedAddress) => void;
  readonly initiateWrite: (address: DecomposedAddress, data: number) => void;
  readonly initiateBurstRead: (address: DecomposedAddress, length: number) => { success: boolean; error?: string };
  readonly decomposeAddress: (addr: number) => DecomposedAddress;
}

export function useMemoryOperations({
  initiateRead,
  initiateWrite,
  initiateBurstRead,
  decomposeAddress,
}: UseMemoryOperationsProps) {
  const selection = useMemorySelection();

  const handlers = useMemoryHandlers({
    selectedBank: selection.selectedBank,
    selectedRow: selection.selectedRow,
    selectedColumn: selection.selectedColumn,
    selectedData: selection.selectedData,
    selectedBurstLength: selection.selectedBurstLength,
    setSelectedBank: selection.setSelectedBank,
    setSelectedRow: selection.setSelectedRow,
    setSelectedColumn: selection.setSelectedColumn,
    initiateRead,
    initiateWrite,
    initiateBurstRead,
    decomposeAddress,
  });

  return {
    ...selection,
    ...handlers,
  };
}
