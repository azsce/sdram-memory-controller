"use client";
import { CounterModule } from "@/src/components/circuit/modules/counter-module";
import { FSMModule } from "@/src/components/circuit/modules/fsm-module";
import type { FSMState } from "@/src/lib/types";
import type { SectionProps } from "./types";

interface ControlLogicSectionProps extends SectionProps {
  readonly fsmState: FSMState;
}

export function ControlLogicSection({ activeComponents, showCircuitView, fsmState }: ControlLogicSectionProps) {
  return (
    <g>
      <text className="fill-muted-foreground text-[10px] font-medium">Control Logic</text>

      <CounterModule
        x={0}
        y={15}
        width={130}
        height={35}
        label="REF_CNTR"
        bits={12}
        isActive={activeComponents.includes("REFRESH_COUNTER")}
        showInternal={showCircuitView}
      />

      <CounterModule
        x={0}
        y={60}
        width={130}
        height={35}
        label="COL_CNTR"
        bits={10}
        isActive={activeComponents.includes("COLUMN_COUNTER")}
        showInternal={showCircuitView}
      />

      <FSMModule
        x={0}
        y={105}
        width={130}
        height={50}
        currentState={fsmState}
        isActive={activeComponents.includes("FSM")}
      />
    </g>
  );
}
