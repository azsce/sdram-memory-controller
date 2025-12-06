import { CPUBlock } from "@/src/components/circuit/blocks/cpu-block";
import type { RegisterIndex } from "@/src/components/circuit/blocks/cpu-block/types";
import type { CPUState, CPURegisters } from "@/src/lib/types";

interface CPUZoneProps {
  readonly isActive: boolean;
  readonly cpuState: CPUState;
  readonly currentAddress: number;
  readonly dataValue: number;
  readonly cpuRegisters?: CPURegisters;
  readonly highlightedRegisterIndex?: RegisterIndex | null;
  readonly isRegisterClearing?: boolean;
  readonly previousRegisterValues?: CPURegisters | null;
  readonly onMouseEnter: (e: React.MouseEvent<SVGGElement>) => void;
  readonly onMouseLeave: () => void;
  readonly onClick: (e: React.MouseEvent<SVGGElement>) => void;
  readonly isCtrlPressed: boolean;
}

export function CPUZone({
  isActive,
  cpuState,
  currentAddress,
  dataValue,
  cpuRegisters,
  highlightedRegisterIndex,
  isRegisterClearing,
  previousRegisterValues,
  onMouseEnter,
  onMouseLeave,
  onClick,
  isCtrlPressed,
}: CPUZoneProps) {
  return (
    <g
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onClick={onClick}
      className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
    >
      <CPUBlock
        x={50}
        y={100}
        isActive={isActive}
        cpuState={cpuState}
        currentAddress={currentAddress}
        dataValue={dataValue}
        cpuRegisters={cpuRegisters}
        highlightedRegisterIndex={highlightedRegisterIndex}
        isRegisterClearing={isRegisterClearing}
        previousRegisterValues={previousRegisterValues}
      />
    </g>
  );
}
