"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { useUIStore } from "@/src/store/ui-store";
import { WaveformView } from "./waveform-view";
import { DebugView } from "./debug-view";
import { PanelTabs } from "./panel-tabs";
import { READ_STEPS, WRITE_STEPS } from "./constants";

export function BottomPanel() {
  const {
    waveformHistory,
    tick,
    fsmState,
    pendingRequest,
    currentLifecycleStep,
    completedLifecycleSteps,
    controlSignals,
    currentAddress,
  } = useSimulationStore();
  const { bottomPanelTab, setBottomPanelTab } = useUIStore();

  const signals = ["CLK", "RAS_N", "CAS_N", "WE_N", "CS_N", "READY", "BUSY"] as const;
  const visibleSamples = waveformHistory.slice(-100);
  const sampleWidth = 8;
  const signalHeight = 20;

  const isReadOperation = pendingRequest?.type === "READ" || fsmState === "READ";
  const lifecycle = isReadOperation ? READ_STEPS : WRITE_STEPS;

  return (
    <div className="h-full flex flex-col bg-card">
      <PanelTabs activeTab={bottomPanelTab} onTabChange={setBottomPanelTab} tick={tick} />

      {bottomPanelTab === "waveform" ? (
        <WaveformView
          visibleSamples={visibleSamples}
          signals={signals}
          sampleWidth={sampleWidth}
          signalHeight={signalHeight}
        />
      ) : (
        <DebugView
          fsmState={fsmState}
          controlSignals={controlSignals}
          currentAddress={currentAddress}
          lifecycle={lifecycle}
          completedLifecycleSteps={completedLifecycleSteps}
          currentLifecycleStep={currentLifecycleStep}
          pendingRequest={pendingRequest}
        />
      )}
    </div>
  );
}
