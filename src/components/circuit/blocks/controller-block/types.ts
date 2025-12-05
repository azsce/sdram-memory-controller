import type { FSMState, ControlSignals } from "@/src/lib/types";

export interface ControllerBlockProps {
  readonly x: number;
  readonly y: number;
  readonly isActive: boolean;
  readonly fsmState: FSMState;
  readonly controlSignals: ControlSignals;
  readonly activeComponents: string[];
  readonly showCircuitView: boolean;
}

export interface SectionProps {
  readonly activeComponents: string[];
  readonly showCircuitView: boolean;
}

export interface ControlSignalsProps {
  readonly controlSignals: ControlSignals;
}
