"use client";

import { memo, useMemo } from "react";
import type React from "react";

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

interface LineState {
  readonly stroke: string;
  readonly strokeWidth: number;
  readonly strokeOpacity: number;
  readonly shouldAnimate: boolean;
}

const getLineState = (isActiveWL: boolean, isRefreshingRow: boolean): LineState => {
  if (isRefreshingRow) {
    return {
      stroke: "#8b5cf6",
      strokeWidth: 2,
      strokeOpacity: 1,
      shouldAnimate: true,
    };
  }
  if (isActiveWL) {
    return {
      stroke: "#ef4444",
      strokeWidth: 2,
      strokeOpacity: 1,
      shouldAnimate: false,
    };
  }
  return {
    stroke: "currentColor",
    strokeWidth: 1,
    strokeOpacity: 0.3,
    shouldAnimate: false,
  };
};

interface WordLineProps {
  readonly index: number;
  readonly activeRow: number;
  readonly isHiddenRefreshing: boolean;
  readonly currentRefreshRow: number;
}

const WordLine = memo(({ index, activeRow, isHiddenRefreshing, currentRefreshRow }: WordLineProps) => {
  const rowPair = index * 2;
  const isActiveWL = activeRow === rowPair || activeRow === rowPair + 1;
  const isRefreshingRow =
    isHiddenRefreshing && (currentRefreshRow === rowPair || currentRefreshRow === rowPair + 1);
  const lineState = getLineState(isActiveWL, isRefreshingRow);

  return (
    <line
      x1={ROW_DECODER_WIDTH}
      y1={20 + index * 35}
      x2={70}
      y2={20 + index * 35}
      stroke={lineState.stroke}
      strokeWidth={lineState.strokeWidth}
      strokeOpacity={lineState.strokeOpacity}
      className={lineState.shouldAnimate ? "animate-pulse" : ""}
    />
  );
});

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
        Row Decoder (4→16)
      </text>
    ),
    []
  );

  const lines = useMemo(
    () =>
      Array.from({ length: WORD_LINES_COUNT }).map((_, i) => (
        <WordLine
          key={i}
          index={i}
          activeRow={activeRow}
          isHiddenRefreshing={isHiddenRefreshing}
          currentRefreshRow={currentRefreshRow}
        />
      )),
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
