"use client";

import { memo, useMemo } from "react";
import type React from "react";
import { DISPLAY_SIZE } from "./constants";

const ROW_DECODER_WIDTH = 50;
const ROW_DECODER_HEIGHT = 300;
const WORD_LINES_COUNT = 8;

interface RowDecoderProps {
  readonly isActive: boolean;
  readonly activeRow: number;
  readonly isHiddenRefreshing: boolean;
  readonly currentRefreshRow: number;
  readonly isCtrlPressed?: boolean;
  readonly onComponentHover?: (componentId: string, e: React.MouseEvent) => void;
  readonly onComponentLeave?: () => void;
  readonly onComponentClick?: (componentId: string, e: React.MouseEvent) => void;
}

const RowDecoderComponent = ({
  isActive,
  activeRow,
  isHiddenRefreshing,
  currentRefreshRow,
  isCtrlPressed,
  onComponentHover,
  onComponentLeave,
  onComponentClick,
}: RowDecoderProps) => {
  const background = useMemo(
    () => (
      <rect
        x={0}
        y={0}
        width={ROW_DECODER_WIDTH}
        height={ROW_DECODER_HEIGHT}
        rx={4}
        fill={isActive ? "#ef4444" : "currentColor"}
        fillOpacity={isActive ? 0.2 : 0.1}
        stroke={isActive ? "#ef4444" : "currentColor"}
        strokeOpacity={0.5}
      />
    ),
    [isActive]
  );

  const label = useMemo(
    () => (
      <text
        x={ROW_DECODER_WIDTH / 2}
        y={ROW_DECODER_HEIGHT / 2}
        textAnchor="middle"
        className="fill-foreground text-[9px] font-medium"
        transform={`rotate(-90, ${String(ROW_DECODER_WIDTH / 2)}, ${String(ROW_DECODER_HEIGHT / 2)})`}
      >
        Row Decoder (12→4096)
      </text>
    ),
    []
  );

  const lines = useMemo(
    () =>
      Array.from({ length: WORD_LINES_COUNT }).map((_, i) => {
        const isActiveWL = activeRow % DISPLAY_SIZE === i * 2;
        const isRefreshingRow = isHiddenRefreshing && currentRefreshRow === i * 2;
        let lineStroke = "currentColor";
        if (isRefreshingRow) {
          lineStroke = "#8b5cf6";
        } else if (isActiveWL) {
          lineStroke = "#ef4444";
        }
        return (
          <line
            key={i}
            x1={ROW_DECODER_WIDTH}
            y1={20 + i * 35}
            x2={70}
            y2={20 + i * 35}
            stroke={lineStroke}
            strokeWidth={isRefreshingRow || isActiveWL ? 2 : 1}
            strokeOpacity={isRefreshingRow || isActiveWL ? 1 : 0.3}
            className={isRefreshingRow ? "animate-pulse" : ""}
          />
        );
      }),
    [activeRow, isHiddenRefreshing, currentRefreshRow]
  );

  return (
    <g
      transform="translate(10, 60)"
      onMouseEnter={e => onComponentHover?.("ROW_DECODER", e)}
      onMouseLeave={onComponentLeave}
      onClick={e => onComponentClick?.("ROW_DECODER", e)}
      className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
    >
      {background}
      {label}
      {lines}
    </g>
  );
};

export const RowDecoder = memo(RowDecoderComponent);
