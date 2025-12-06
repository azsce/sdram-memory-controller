import { AnimatedWire } from "@/src/components/circuit/primitives/animated-wire";
import { DataBusWire } from "@/src/components/circuit/primitives/data-bus-wire";
import type { FSMState, ControlSignals, DataBusAnimationState, DataBusDirection } from "@/src/lib/types";

/**
 * Determines data bus direction based on FSM state.
 * Requirements: 25.3 - Data bus shows animated flow in direction: Memory → CPU for reads
 */
function getDataBusDirection(
  fsmState: FSMState,
  animationDirection?: DataBusDirection
): DataBusDirection {
  // Use animation state direction if provided
  if (animationDirection) {
    return animationDirection;
  }
  
  // Determine direction from FSM state
  const isReadOperation = fsmState === "READ" || fsmState === "BURST_READ";
  if (isReadOperation) {
    return "MEMORY_TO_CPU";
  }
  
  const isWriteOperation = fsmState === "WRITE" || fsmState === "BURST_WRITE";
  if (isWriteOperation) {
    return "CPU_TO_MEMORY";
  }
  
  return "IDLE";
}

interface BusWiresProps {
  readonly isAddressBusActive: boolean;
  readonly isDataBusActive: boolean;
  readonly isControlBusActive: boolean;
  readonly fsmState: FSMState;
  readonly controlSignals: ControlSignals;
  /** Data bus animation state for directional flow (Requirements: 25.2-25.3, 25.19-25.21) */
  readonly dataBusAnimation?: DataBusAnimationState;
}

export function BusWires({
  isAddressBusActive,
  isDataBusActive,
  isControlBusActive,
  fsmState,
  controlSignals,
  dataBusAnimation,
}: BusWiresProps) {
  // Determine data bus direction based on FSM state and animation state
  // Requirements: 25.3 - Data bus shows animated flow in direction: Memory → CPU for reads
  const dataBusDirection = getDataBusDirection(fsmState, dataBusAnimation?.direction);

  const isDataBusAnimating = dataBusAnimation?.isActive ?? isDataBusActive;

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

      {/* Data Bus: CPU to Controller - with directional animation (Requirements: 25.2-25.3, 25.19-25.21) */}
      <DataBusWire
        id="data-bus-1"
        path="M 230 260 L 320 260"
        active={isDataBusAnimating}
        direction={dataBusDirection}
        packets={dataBusAnimation?.packets}
        label="DATA[31:0]"
        labelPosition={{ x: 275, y: 250 }}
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

      {/* Data Bus: Controller to Memory - with directional animation (Requirements: 25.2-25.3, 25.19-25.21) */}
      <DataBusWire
        id="data-bus-2"
        path="M 620 380 L 720 380"
        active={fsmState === "READ" || fsmState === "WRITE" || fsmState === "BURST_READ" || fsmState === "BURST_WRITE"}
        direction={dataBusDirection}
        packets={dataBusAnimation?.packets}
        label="DQ[31:0]"
        labelPosition={{ x: 670, y: 370 }}
      />
    </>
  );
}
