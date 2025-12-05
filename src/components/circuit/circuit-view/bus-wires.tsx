import { AnimatedWire } from "@/src/components/circuit/primitives/animated-wire";
import type { FSMState, ControlSignals } from "@/src/lib/types";

interface BusWiresProps {
  readonly isAddressBusActive: boolean;
  readonly isDataBusActive: boolean;
  readonly isControlBusActive: boolean;
  readonly fsmState: FSMState;
  readonly controlSignals: ControlSignals;
}

export function BusWires({
  isAddressBusActive,
  isDataBusActive,
  isControlBusActive,
  fsmState,
  controlSignals,
}: BusWiresProps) {
  return (
    <>
      {/* CPU to Controller Wires */}
      <AnimatedWire
        id="addr-bus-1"
        path="M 230 180 L 320 180"
        active={isAddressBusActive}
        signalType="address"
        label="ADDR[31:0]"
        labelPosition={{ x: 275, y: 170 }}
      />

      <AnimatedWire
        id="ctrl-bus-1"
        path="M 230 220 L 320 220"
        active={isControlBusActive}
        signalType="control"
        label="CTRL"
        labelPosition={{ x: 275, y: 210 }}
      />

      <AnimatedWire
        id="data-bus-1"
        path="M 230 260 L 320 260"
        active={isDataBusActive}
        signalType="data"
        label="DATA[31:0]"
        labelPosition={{ x: 275, y: 250 }}
        bidirectional
      />

      {/* Controller to Memory Wires */}
      <AnimatedWire
        id="addr-bus-2"
        path="M 620 160 L 720 160"
        active={controlSignals.RAS_N === 0 || controlSignals.CAS_N === 0}
        signalType="address"
        label="A[11:0], BA[1:0]"
        labelPosition={{ x: 670, y: 150 }}
      />

      <AnimatedWire
        id="ctrl-bus-2"
        path="M 620 200 L 720 200"
        active={controlSignals.CS_N === 0}
        signalType="control"
        label="RAS/CAS/WE/CS"
        labelPosition={{ x: 670, y: 190 }}
      />

      <AnimatedWire
        id="data-bus-2"
        path="M 620 380 L 720 380"
        active={fsmState === "READ" || fsmState === "WRITE"}
        signalType="data"
        label="DQ[31:0]"
        labelPosition={{ x: 670, y: 370 }}
        bidirectional
      />
    </>
  );
}
