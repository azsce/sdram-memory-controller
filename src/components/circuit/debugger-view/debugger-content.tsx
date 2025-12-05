"use client";

import type {
  FSMState,
  ControlSignals,
  DecomposedAddress,
  HiddenRefreshState,
  ReadLifecycleStep,
  WriteLifecycleStep,
} from "@/src/lib/types";
import { DebuggerHeader } from "./debugger-header";
import { ControlSignals as ControlSignalsComponent } from "./control-signals";
import { AddressDataDisplay } from "./address-data-display";
import { HiddenRefreshPanel } from "./hidden-refresh-panel";
import { LifecycleSteps } from "./lifecycle-steps";
import { IdleState } from "./idle-state";

interface DebuggerContentProps {
  readonly operationType: string;
  readonly tick: number;
  readonly fsmState: FSMState;
  readonly controlSignals: ControlSignals;
  readonly senseAmpState: number | null;
  readonly currentAddress: DecomposedAddress | null;
  readonly dataInputRegister: number;
  readonly dataOutputRegister: number;
  readonly isHiddenRefresh: boolean;
  readonly hiddenRefresh: HiddenRefreshState;
  readonly totalRowsToRefresh: number;
  readonly showLifecycleSteps: boolean;
  readonly lifecycle: {
    step: ReadLifecycleStep | WriteLifecycleStep;
    label: string;
    code: string;
    component: string;
  }[];
  readonly currentLifecycleStep: ReadLifecycleStep | WriteLifecycleStep | null;
  readonly completedLifecycleSteps: (ReadLifecycleStep | WriteLifecycleStep)[];
  readonly showIdleState: boolean;
}

export function DebuggerContent({
  operationType,
  tick,
  fsmState,
  controlSignals,
  senseAmpState,
  currentAddress,
  dataInputRegister,
  dataOutputRegister,
  isHiddenRefresh,
  hiddenRefresh,
  totalRowsToRefresh,
  showLifecycleSteps,
  lifecycle,
  currentLifecycleStep,
  completedLifecycleSteps,
  showIdleState,
}: Readonly<DebuggerContentProps>) {
  return (
    <div className="w-full h-full p-3 overflow-auto">
      <div className="space-y-3">
        <DebuggerHeader operationType={operationType} tick={tick} fsmState={fsmState} />

        <ControlSignalsComponent controlSignals={controlSignals} senseAmpState={senseAmpState} />

        {currentAddress && (
          <AddressDataDisplay
            currentAddress={currentAddress}
            dataInputRegister={dataInputRegister}
            dataOutputRegister={dataOutputRegister}
          />
        )}

        {isHiddenRefresh && (
          <HiddenRefreshPanel
            hiddenRefresh={hiddenRefresh}
            totalRowsToRefresh={totalRowsToRefresh}
            controlSignals={controlSignals}
          />
        )}

        {showLifecycleSteps && (
          <LifecycleSteps
            lifecycle={lifecycle}
            currentLifecycleStep={currentLifecycleStep}
            completedLifecycleSteps={completedLifecycleSteps}
          />
        )}

        {showIdleState && <IdleState />}
      </div>
    </div>
  );
}
