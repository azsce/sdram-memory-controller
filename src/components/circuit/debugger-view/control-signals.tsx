"use client";

import { cn } from "@/src/lib/utils";
import type { ControlSignals } from "@/src/lib/types";

interface ControlSignalsProps {
  readonly controlSignals: ControlSignals;
  readonly senseAmpState: number | null;
}

const SIGNAL_CONFIGS = [
  { name: "RAS", key: "RAS_N" as const, color: "#ef4444" },
  { name: "CAS", key: "CAS_N" as const, color: "#f97316" },
  { name: "WE", key: "WE_N" as const, color: "#eab308" },
  { name: "CS", key: "CS_N" as const, color: "#8b5cf6" },
];

export function ControlSignals({ controlSignals, senseAmpState }: Readonly<ControlSignalsProps>) {
  return (
    <div className="flex items-center gap-1 flex-wrap">
      {SIGNAL_CONFIGS.map(signal => (
        <div
          key={signal.name}
          className={cn(
            "flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono",
            controlSignals[signal.key] === 0 ? "border-current bg-current/10" : "border-border bg-muted/50"
          )}
          style={{ borderColor: controlSignals[signal.key] === 0 ? signal.color : undefined }}
        >
          <span className="text-muted-foreground">{signal.name}:</span>
          <span style={{ color: controlSignals[signal.key] === 0 ? signal.color : undefined }}>
            {controlSignals[signal.key] === 0 ? "0" : "1"}
          </span>
        </div>
      ))}
      <div
        className={cn(
          "flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono",
          senseAmpState !== null ? "border-purple-500 bg-purple-500/10" : "border-border bg-muted/50"
        )}
      >
        <span className="text-muted-foreground">Buf:</span>
        <span className={senseAmpState !== null ? "text-purple-400" : "text-muted-foreground"}>
          {senseAmpState !== null ? `R${String(senseAmpState)}` : "-"}
        </span>
      </div>
    </div>
  );
}
