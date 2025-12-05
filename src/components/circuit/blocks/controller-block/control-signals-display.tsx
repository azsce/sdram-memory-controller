"use client";
import { SIGNAL_COLORS } from "./constants";
import type { ControlSignalsProps } from "./types";

import type { SignalLevel } from "@/src/lib/types";

interface SignalBoxProps {
  readonly x: number;
  readonly label: string;
  readonly value: SignalLevel;
  readonly color: string;
}

function SignalBox({ x, label, value, color }: SignalBoxProps) {
  const isActive = value === 0;

  return (
    <>
      <rect
        x={x}
        y={0}
        width={65}
        height={24}
        rx={3}
        fill={isActive ? color : "currentColor"}
        fillOpacity={isActive ? 0.3 : 0.1}
        stroke={isActive ? color : "currentColor"}
        strokeOpacity={0.5}
      />
      <text x={x + 32} y={16} textAnchor="middle" className="text-[10px] font-mono fill-foreground">
        {label}: {value}
      </text>
    </>
  );
}

export function ControlSignalsDisplay({ controlSignals }: Readonly<ControlSignalsProps>) {
  return (
    <g>
      <text className="fill-muted-foreground text-[10px] font-medium">Control Signals</text>

      <g transform="translate(0, 15)">
        <SignalBox x={0} label="RAS̄" value={controlSignals.RAS_N} color={SIGNAL_COLORS.RAS_N} />
        <SignalBox x={70} label="CAS̄" value={controlSignals.CAS_N} color={SIGNAL_COLORS.CAS_N} />
        <SignalBox x={140} label="WĒ" value={controlSignals.WE_N} color={SIGNAL_COLORS.WE_N} />
        <SignalBox x={210} label="CS̄" value={controlSignals.CS_N} color={SIGNAL_COLORS.CS_N} />
      </g>
    </g>
  );
}
