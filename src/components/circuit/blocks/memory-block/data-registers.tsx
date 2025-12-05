"use client";

import { memo } from "react";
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

interface RegisterProps {
  readonly x: number;
  readonly value: number;
  readonly isActive: boolean;
  readonly activeColor: string;
  readonly title: string;
  readonly componentId: string;
  readonly isCtrlPressed?: boolean;
  readonly onComponentHover?: (componentId: string, e: React.MouseEvent) => void;
  readonly onComponentLeave?: () => void;
  readonly onComponentClick?: (componentId: string, e: React.MouseEvent) => void;
  readonly showValidBadge?: boolean;
}

const Register = memo(
  ({
    x,
    value,
    isActive,
    activeColor,
    title,
    componentId,
    isCtrlPressed,
    onComponentHover,
    onComponentLeave,
    onComponentClick,
    showValidBadge,
  }: RegisterProps) => (
    <g
      onMouseEnter={e => onComponentHover?.(componentId, e)}
      onMouseLeave={onComponentLeave}
      onClick={e => onComponentClick?.(componentId, e)}
      className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
    >
      <rect
        x={x}
        y={0}
        width={130}
        height={35}
        rx={4}
        fill={isActive ? activeColor : "currentColor"}
        fillOpacity={isActive ? 0.2 : 0.1}
        stroke={isActive ? activeColor : "currentColor"}
        strokeOpacity={0.5}
      />
      <text x={x + 65} y={13} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
        {title}
      </text>
      <text x={x + 65} y={26} textAnchor="middle" className="fill-muted-foreground text-[8px] font-mono">
        {`0x${value.toString(16).padStart(2, "0").toUpperCase()}`}
      </text>
      {showValidBadge && (
        <g transform={`translate(${String(x + 100)}, 5)`}>
          <rect x={0} y={0} width={26} height={10} rx={2} fill="#22c55e" fillOpacity={0.3} />
          <text x={13} y={8} textAnchor="middle" className="fill-green-400 text-[6px] font-medium">
            VALID
          </text>
        </g>
      )}
    </g>
  )
);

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
}: DataRegistersProps) => (
  <g transform="translate(70, 455)">
    <Register
      x={0}
      value={dataOutputRegister}
      isActive={isOutputActive}
      activeColor="#22c55e"
      title="Data Output"
      componentId="DATA_OUTPUT_REG"
      isCtrlPressed={isCtrlPressed}
      onComponentHover={onComponentHover}
      onComponentLeave={onComponentLeave}
      onComponentClick={onComponentClick}
      showValidBadge={showValidBadge}
    />
    <Register
      x={140}
      value={dataInputRegister}
      isActive={isInputActive}
      activeColor="#f97316"
      title="Data Input"
      componentId="DATA_INPUT_REG"
      isCtrlPressed={isCtrlPressed}
      onComponentHover={onComponentHover}
      onComponentLeave={onComponentLeave}
      onComponentClick={onComponentClick}
    />
  </g>
);

export const DataRegisters = memo(DataRegistersComponent);
