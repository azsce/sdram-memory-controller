import { useMemo } from "react";
import type { FSMState, MemoryRequest, BankState, DecomposedAddress } from "@/src/lib/types";
import { READ_LIFECYCLE, WRITE_LIFECYCLE } from "./constants";
import { getOperationType } from "./utils";

interface UseDebuggerStateParams {
  fsmState: FSMState;
  pendingRequest: MemoryRequest | null;
  banks: BankState[];
  currentAddress: DecomposedAddress | null;
}

function useOperationFlags(fsmState: FSMState, pendingRequest: MemoryRequest | null) {
  const isReadOperation = useMemo(
    () => pendingRequest?.type === "READ" || fsmState === "READ",
    [pendingRequest?.type, fsmState]
  );

  const isHiddenRefresh = useMemo(() => fsmState === "HIDDEN_REFRESH", [fsmState]);

  return { isReadOperation, isHiddenRefresh };
}

function useSenseAmpState(banks: BankState[], currentAddress: DecomposedAddress | null) {
  const activeBank = useMemo(() => currentAddress?.bank ?? 0, [currentAddress?.bank]);
  return useMemo(() => banks[activeBank]?.activeRow ?? null, [banks, activeBank]);
}

function useVisibilityFlags(fsmState: FSMState, pendingRequest: MemoryRequest | null, isHiddenRefresh: boolean) {
  const showLifecycleSteps = useMemo(
    () => !isHiddenRefresh && (fsmState !== "IDLE" || Boolean(pendingRequest)),
    [isHiddenRefresh, fsmState, pendingRequest]
  );

  const showIdleState = useMemo(
    () => fsmState === "IDLE" && !pendingRequest && !isHiddenRefresh,
    [fsmState, pendingRequest, isHiddenRefresh]
  );

  return { showLifecycleSteps, showIdleState };
}

export function useDebuggerState({ fsmState, pendingRequest, banks, currentAddress }: UseDebuggerStateParams) {
  const { isReadOperation, isHiddenRefresh } = useOperationFlags(fsmState, pendingRequest);

  const lifecycle = useMemo(() => (isReadOperation ? READ_LIFECYCLE : WRITE_LIFECYCLE), [isReadOperation]);

  const senseAmpState = useSenseAmpState(banks, currentAddress);

  const operationType = useMemo(
    () => getOperationType(isHiddenRefresh, isReadOperation),
    [isHiddenRefresh, isReadOperation]
  );

  const { showLifecycleSteps, showIdleState } = useVisibilityFlags(fsmState, pendingRequest, isHiddenRefresh);

  return {
    isReadOperation,
    isHiddenRefresh,
    lifecycle,
    senseAmpState,
    operationType,
    showLifecycleSteps,
    showIdleState,
  };
}
