import { ControllerBlock } from "@/src/components/circuit/blocks/controller-block";
import type { FSMState, ControlSignals } from "@/src/lib/types";

interface ControllerZoneProps {
  readonly isActive: boolean;
  readonly fsmState: FSMState;
  readonly controlSignals: ControlSignals;
  readonly activeComponents: string[];
  readonly showCircuitView: boolean;
  readonly onMouseEnter: (e: React.MouseEvent<SVGGElement>) => void;
  readonly onMouseLeave: () => void;
  readonly onClick: (e: React.MouseEvent<SVGGElement>) => void;
  readonly isCtrlPressed: boolean;
}

export function ControllerZone({
  isActive,
  fsmState,
  controlSignals,
  activeComponents,
  showCircuitView,
  onMouseEnter,
  onMouseLeave,
  onClick,
  isCtrlPressed,
}: ControllerZoneProps) {
  return (
    <g
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={onClick}
      className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
    >
      <ControllerBlock
        x={320}
        y={100}
        isActive={isActive}
        fsmState={fsmState}
        controlSignals={controlSignals}
        activeComponents={activeComponents}
        showCircuitView={showCircuitView}
      />
    </g>
  );
}
