"use client";

import { memo, useMemo } from "react";
import type React from "react";

interface DataRegistersProps {
  readonly dataOutputRegister: number;
  readonly dataInputRegister: number;
  readonly isOutputActive: boolean;
  readonly isInputActive: boolean;
  readonly showValidBadge: boolean;
  readonly isCtrlPressed?: boolean;
  readonly onComponentHover?: (componentId: string, e: React.MouseEvent) => void;
  readonly onComponentLeave?: () => void;
  readonly onComponentClick?: (componentId: string, e: React.MouseEvent) => void;
}

const DataRegistersComponent = ({
  dataOutputRegister,
  dataInputRegister,
  isOutputActive,
  isInputActive,
  showValidBadge,
  isCtrlPressed,
  onComponentHover,
  onComponentLeave,
  onComponentClick,
}: DataRegistersProps) => {
  const outputRect = useMemo(
    () => (
      <rect
        x={0}
        y={0}
        width={130}
        height={35}
        rx={4}
        fill={isOutputActive ? "#22c55e" : "currentColor"}
        fillOpacity={isOutputActive ? 0.2 : 0.1}
        stroke={isOutputActive ? "#22c55e" : "currentColor"}
        strokeOpacity={0.5}
      />
    ),
    [isOutputActive]
  );

  const outputTitle = useMemo(
    () => (
      <text x={65} y={13} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
        Data Output
      </text>
    ),
    []
  );

  const validBadge = useMemo(
    () =>
      showValidBadge ? (
        <g transform="translate(100, 5)">
          <rect x={0} y={0} width={26} height={10} rx={2} fill="#22c55e" fillOpacity={0.3} />
          <text x={13} y={8} textAnchor="middle" className="fill-green-400 text-[6px] font-medium">
            VALID
          </text>
        </g>
      ) : null,
    [showValidBadge]
  );

  const inputRect = useMemo(
    () => (
      <rect
        x={140}
        y={0}
        width={130}
        height={35}
        rx={4}
        fill={isInputActive ? "#f97316" : "currentColor"}
        fillOpacity={isInputActive ? 0.2 : 0.1}
        stroke={isInputActive ? "#f97316" : "currentColor"}
        strokeOpacity={0.5}
      />
    ),
    [isInputActive]
  );

  const inputTitle = useMemo(
    () => (
      <text x={205} y={13} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
        Data Input
      </text>
    ),
    []
  );

  return (
    <g transform="translate(70, 455)">
      <g
        onMouseEnter={e => onComponentHover?.("DATA_OUTPUT_REG", e)}
        onMouseLeave={onComponentLeave}
        onClick={e => onComponentClick?.("DATA_OUTPUT_REG", e)}
        className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
      >
        {outputRect}
        {outputTitle}
        <text x={65} y={26} textAnchor="middle" className="fill-muted-foreground text-[8px] font-mono">
          0x{dataOutputRegister.toString(16).padStart(2, "0").toUpperCase()}
        </text>
        {validBadge}
      </g>

      <g
        onMouseEnter={e => onComponentHover?.("DATA_INPUT_REG", e)}
        onMouseLeave={onComponentLeave}
        onClick={e => onComponentClick?.("DATA_INPUT_REG", e)}
        className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
      >
        {inputRect}
        {inputTitle}
        <text x={205} y={26} textAnchor="middle" className="fill-muted-foreground text-[8px] font-mono">
          0x{dataInputRegister.toString(16).padStart(2, "0").toUpperCase()}
        </text>
      </g>
    </g>
  );
};

export const DataRegisters = memo(DataRegistersComponent);
