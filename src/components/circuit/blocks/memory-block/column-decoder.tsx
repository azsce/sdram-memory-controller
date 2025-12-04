"use client";

import { memo, useMemo } from "react";
import type React from "react";
import { DISPLAY_SIZE, CELL_SIZE } from "./constants";

const COLUMN_DECODER_HEIGHT = 30;

interface ColumnDecoderProps {
  readonly isActive: boolean;
  readonly isCtrlPressed?: boolean;
  readonly onComponentHover?: (componentId: string, e: React.MouseEvent) => void;
  readonly onComponentLeave?: () => void;
  readonly onComponentClick?: (componentId: string, e: React.MouseEvent) => void;
}

const ColumnDecoderComponent = ({
  isActive,
  isCtrlPressed,
  onComponentHover,
  onComponentLeave,
  onComponentClick,
}: ColumnDecoderProps) => {
  const width = DISPLAY_SIZE * CELL_SIZE;

  const background = useMemo(
    () => (
      <rect
        x={0}
        y={0}
        width={width}
        height={COLUMN_DECODER_HEIGHT}
        rx={4}
        fill={isActive ? "#22c55e" : "currentColor"}
        fillOpacity={isActive ? 0.2 : 0.1}
        stroke={isActive ? "#22c55e" : "currentColor"}
        strokeOpacity={0.5}
      />
    ),
    [width, isActive]
  );

  const label = useMemo(
    () => (
      <text x={width / 2} y={18} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
        Column Decoder (10→1024)
      </text>
    ),
    [width]
  );

  return (
    <g
      transform="translate(70, 415)"
      onMouseEnter={e => onComponentHover?.("COLUMN_DECODER", e)}
      onMouseLeave={onComponentLeave}
      onClick={e => onComponentClick?.("COLUMN_DECODER", e)}
      className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
    >
      {background}
      {label}
    </g>
  );
};

export const ColumnDecoder = memo(ColumnDecoderComponent);
