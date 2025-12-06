import type { FSMState, ControlSignals, RefreshState, RefreshConfig } from "@/src/lib/types";

export interface ControllerBlockProps {
  readonly x: number;
  readonly y: number;
  readonly isActive: boolean;
  readonly fsmState: FSMState;
  readonly controlSignals: ControlSignals;
  readonly activeComponents: string[];
  readonly showCircuitView: boolean;
  readonly refreshState: RefreshState;
  readonly refreshConfig: RefreshConfig;
  readonly isBlockingCPU: boolean;
  readonly currentTick: number;
}

export interface SectionProps {
  readonly activeComponents: string[];
  readonly showCircuitView: boolean;
}

export interface ControlSignalsProps {
  readonly controlSignals: ControlSignals;
}
