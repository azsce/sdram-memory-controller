"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { useDebuggerState } from "./use-debugger-state";
import { DebuggerContent } from "./debugger-content";

export function DebuggerView() {
  const storeState = useSimulationStore();
  const debuggerState = useDebuggerState({
    fsmState: storeState.fsmState,
    pendingRequest: storeState.pendingRequest,
    banks: storeState.banks,
    currentAddress: storeState.currentAddress,
  });

  return (
    <DebuggerContent
      operationType={debuggerState.operationType}
      tick={storeState.tick}
      fsmState={storeState.fsmState}
      controlSignals={storeState.controlSignals}
      senseAmpState={debuggerState.senseAmpState}
      currentAddress={storeState.currentAddress}
      dataInputRegister={storeState.dataInputRegister}
      dataOutputRegister={storeState.dataOutputRegister}
      isHiddenRefresh={debuggerState.isHiddenRefresh}
      hiddenRefresh={storeState.hiddenRefresh}
      showLifecycleSteps={debuggerState.showLifecycleSteps}
      lifecycle={debuggerState.lifecycle}
      currentLifecycleStep={storeState.currentLifecycleStep}
      completedLifecycleSteps={storeState.completedLifecycleSteps}
      showIdleState={debuggerState.showIdleState}
      refreshState={storeState.refreshState}
      refreshConfig={storeState.refreshConfig}
    />
  );
}
