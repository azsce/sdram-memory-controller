import type { DecomposedAddress } from "@/src/lib/types";
import { useMemorySelection } from "./hooks/use-memory-selection";
import { useMemoryHandlers } from "./hooks/use-memory-handlers";

interface UseMemoryOperationsProps {
  readonly initiateRead: (address: DecomposedAddress) => void;
  readonly initiateWrite: (address: DecomposedAddress, data: number) => void;
  readonly decomposeAddress: (addr: number) => DecomposedAddress;
}

export function useMemoryOperations({ initiateRead, initiateWrite, decomposeAddress }: UseMemoryOperationsProps) {
  const selection = useMemorySelection();

  const handlers = useMemoryHandlers({
    selectedBank: selection.selectedBank,
    selectedRow: selection.selectedRow,
    selectedColumn: selection.selectedColumn,
    selectedData: selection.selectedData,
    setSelectedBank: selection.setSelectedBank,
    setSelectedRow: selection.setSelectedRow,
    setSelectedColumn: selection.setSelectedColumn,
    initiateRead,
    initiateWrite,
    decomposeAddress,
  });

  return {
    ...selection,
    ...handlers,
  };
}
