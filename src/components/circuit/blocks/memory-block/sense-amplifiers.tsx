"use client";

import { memo, useMemo } from "react";
import { cn } from "@/src/lib/utils";
import type React from "react";
import { DISPLAY_SIZE, CELL_SIZE } from "./constants";

const SENSE_AMP_HEIGHT = 40;
const BUFFER_WIDTH = 140;
const BUFFER_HEIGHT = 16;

interface SenseAmplifiersProps {
  readonly isActive: boolean;
  readonly fill: string;
  readonly fillOpacity: number;
  readonly stroke: string;
  readonly isHiddenRefreshing: boolean;
  readonly senseAmpState: boolean;
  readonly bufferText: string;
  readonly bufferTextClass: string;
  readonly isCtrlPressed?: boolean;
  readonly onComponentHover?: (componentId: string, e: React.MouseEvent) => void;
  readonly onComponentLeave?: () => void;
  readonly onComponentClick?: (componentId: string, e: React.MouseEvent) => void;
}

const isBufferActive = (isHiddenRefreshing: boolean, senseAmpState: boolean): boolean =>
  isHiddenRefreshing || senseAmpState;

const shouldShowIndicator = (senseAmpState: boolean, isHiddenRefreshing: boolean, isActive: boolean): boolean =>
  (senseAmpState || isHiddenRefreshing) && isActive;

const SenseAmplifiersComponent = ({
  isActive,
  fill,
  fillOpacity,
  stroke,
  isHiddenRefreshing,
  senseAmpState,
  bufferText,
  bufferTextClass,
  isCtrlPressed,
  onComponentHover,
  onComponentLeave,
  onComponentClick,
}: SenseAmplifiersProps) => {
  const width = DISPLAY_SIZE * CELL_SIZE;

  const bufferActive = isBufferActive(isHiddenRefreshing, senseAmpState);
  const showIndicator = shouldShowIndicator(senseAmpState, isHiddenRefreshing, isActive);

  const background = useMemo(
    () => (
      <rect
        x={0}
        y={0}
        width={width}
        height={SENSE_AMP_HEIGHT}
        rx={4}
        fill={fill}
        fillOpacity={fillOpacity}
        stroke={stroke}
        strokeWidth={bufferActive ? 2 : 1}
        strokeOpacity={0.5}
        className={cn("transition-all duration-300", isHiddenRefreshing && "animate-pulse")}
      />
    ),
    [width, fill, fillOpacity, stroke, bufferActive, isHiddenRefreshing]
  );

  const title = useMemo(
    () => (
      <text x={width / 2} y={14} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
        Sense Amplifiers (Row Buffer)
      </text>
    ),
    [width]
  );

  const bufferRect = useMemo(
    () => (
      <rect
        x={0}
        y={0}
        width={BUFFER_WIDTH}
        height={BUFFER_HEIGHT}
        rx={3}
        fill={bufferActive ? "#8b5cf6" : "currentColor"}
        fillOpacity={fillOpacity}
      />
    ),
    [bufferActive, fillOpacity]
  );

  const indicator = useMemo(
    () => (showIndicator ? <circle cx={8} cy={8} r={3} fill="#8b5cf6" className="animate-pulse" /> : null),
    [showIndicator]
  );

  const casRasLabel = useMemo(
    () =>
      isHiddenRefreshing ? (
        <g transform={`translate(${String(width - 60)}, 3)`}>
          <text className="fill-muted-foreground text-[7px]">CAS:0 RAS:cycling</text>
        </g>
      ) : null,
    [isHiddenRefreshing, width]
  );

  return (
    <g
      transform="translate(70, 365)"
      onMouseEnter={e => onComponentHover?.("SENSE_AMPS", e)}
      onMouseLeave={onComponentLeave}
      onClick={e => onComponentClick?.("SENSE_AMPS", e)}
      className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
    >
      {background}
      {title}
      <g transform={`translate(${String(width / 2 - 70)}, 20)`}>
        {bufferRect}
        <text x={70} y={12} textAnchor="middle" className={cn("text-[9px] font-mono font-medium", bufferTextClass)}>
          {bufferText}
        </text>
        {indicator}
      </g>
      {casRasLabel}
    </g>
  );
};

export const SenseAmplifiers = memo(SenseAmplifiersComponent);
