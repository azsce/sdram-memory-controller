import { MemoryBlock } from "@/src/components/circuit/blocks/memory-block";

interface MemoryZoneProps {
  readonly isActive: boolean;
  readonly activeComponents: string[];
  readonly showCircuitView: boolean;
  readonly onMouseEnter: (componentId: string, e: React.MouseEvent) => void;
  readonly onMouseLeave: () => void;
  readonly onClick: (componentId: string, e: React.MouseEvent) => void;
  readonly isCtrlPressed: boolean;
  readonly onComponentHover: (componentId: string, e: React.MouseEvent) => void;
  readonly onComponentLeave: () => void;
  readonly onComponentClick: (componentId: string, e: React.MouseEvent) => void;
}

export function MemoryZone({
  isActive,
  activeComponents,
  showCircuitView,
  onMouseEnter,
  onMouseLeave,
  onClick,
  isCtrlPressed,
  onComponentHover,
  onComponentLeave,
  onComponentClick,
}: MemoryZoneProps) {
  return (
    <g
      onMouseEnter={e => {
        onMouseEnter("MEMORY", e);
      }}
      onMouseLeave={onMouseLeave}
      onClick={e => {
        onClick("MEMORY", e);
      }}
      className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
    >
      <MemoryBlock
        x={720}
        y={100}
        isActive={isActive}
        activeComponents={activeComponents}
        showCircuitView={showCircuitView}
        onComponentHover={onComponentHover}
        onComponentLeave={onComponentLeave}
        onComponentClick={onComponentClick}
        isCtrlPressed={isCtrlPressed}
      />
    </g>
  );
}
