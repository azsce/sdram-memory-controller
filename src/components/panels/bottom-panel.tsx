"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { useUIStore } from "@/src/store/ui-store";
import { cn } from "@/src/lib/utils";
import { Activity, Waves } from "lucide-react";

const SIGNAL_COLORS = {
  CLK: "#22c55e",
  RAS_N: "#ef4444",
  CAS_N: "#f97316",
  WE_N: "#eab308",
  CS_N: "#8b5cf6",
  ADDR: "#3b82f6",
  DATA: "#06b6d4",
  READY: "#10b981",
  BUSY: "#f43f5e",
};

const READ_STEPS = [
  { step: "REQ_GEN", label: "ReqGen" },
  { step: "ADDR_LATCH", label: "AddrLatch" },
  { step: "ROW_MUX", label: "RowMux" },
  { step: "RAS_ASSERT", label: "RAS" },
  { step: "CELL_ACCESS", label: "CellAcc" },
  { step: "SENSE_AMP", label: "SenseAmp" },
  { step: "COL_LOAD", label: "ColLoad" },
  { step: "CAS_ASSERT", label: "CAS" },
  { step: "DATA_LATCH", label: "DataLatch" },
  { step: "BUS_DRIVE", label: "BusDrive" },
];

const WRITE_STEPS = [
  { step: "REQ_GEN", label: "ReqGen" },
  { step: "DATA_LATCH", label: "DataLatch" },
  { step: "RAS_ASSERT", label: "RAS" },
  { step: "WE_ASSERT", label: "WE" },
  { step: "COL_GATE", label: "ColGate" },
  { step: "OVERWRITE", label: "Overwrite" },
  { step: "CELL_CHARGE", label: "CellChrg" },
];

type Step =
  | "ROW_MUX"
  | "REQ_GEN"
  | "ADDR_LATCH"
  | "RAS_ASSERT"
  | "CELL_ACCESS"
  | "SENSE_AMP"
  | "COL_LOAD"
  | "CAS_ASSERT"
  | "DATA_LATCH"
  | "BUS_DRIVE"
  | "WE_ASSERT"
  | "COL_GATE"
  | "OVERWRITE"
  | "CELL_CHARGE";

export function BottomPanel() {
  const {
    waveformHistory,
    tick,
    fsmState,
    pendingRequest,
    currentLifecycleStep,
    completedLifecycleSteps,
    controlSignals,
    currentAddress,
  } = useSimulationStore();
  const { bottomPanelTab, setBottomPanelTab } = useUIStore();

  const signals = ["CLK", "RAS_N", "CAS_N", "WE_N", "CS_N", "READY", "BUSY"] as const;
  const visibleSamples = waveformHistory.slice(-100);
  const sampleWidth = 8;
  const signalHeight = 20;

  const isReadOperation = pendingRequest?.type === "READ" || fsmState === "READ";
  const lifecycle = isReadOperation ? READ_STEPS : WRITE_STEPS;

  return (
    <div className="h-full flex flex-col bg-card">
      <div className="h-7 border-b border-border px-2 flex items-center gap-2">
        <button
          onClick={() => {
            setBottomPanelTab("waveform");
          }}
          className={cn(
            "flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium transition-colors",
            bottomPanelTab === "waveform"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Waves className="w-3 h-3" />
          Waveform
        </button>
        <button
          onClick={() => {
            setBottomPanelTab("debug");
          }}
          className={cn(
            "flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium transition-colors",
            bottomPanelTab === "debug"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Activity className="w-3 h-3" />
          Debug
        </button>
        <div className="flex-1" />
        <span className="text-[10px] text-muted-foreground">Tick: {tick}</span>
      </div>

      {bottomPanelTab === "waveform" ? (
        <div className="flex-1 flex overflow-hidden">
          {/* Signal Labels */}
          <div className="w-14 border-r border-border flex flex-col">
            {signals.map(signal => (
              <div
                key={signal}
                className="flex items-center justify-end px-1 border-b border-border/50"
                style={{ height: signalHeight }}
              >
                <span className="text-[9px] font-mono" style={{ color: SIGNAL_COLORS[signal] }}>
                  {signal}
                </span>
              </div>
            ))}
          </div>

          {/* Waveform Canvas */}
          <div className="flex-1 overflow-x-auto overflow-y-hidden">
            <svg
              width={Math.max(visibleSamples.length * sampleWidth, 800)}
              height={signals.length * signalHeight}
              className="bg-background"
            >
              {signals.map((signal, signalIndex) => {
                const y = signalIndex * signalHeight;

                return (
                  <g key={signal}>
                    <line
                      x1={0}
                      y1={y + signalHeight}
                      x2={visibleSamples.length * sampleWidth}
                      y2={y + signalHeight}
                      stroke="currentColor"
                      strokeOpacity={0.1}
                    />
                    <path
                      d={visibleSamples
                        .map((sample, i) => {
                          const value = sample[signal as keyof typeof sample];
                          const isHigh = value === 1 || value === "Z";
                          const yPos = isHigh ? y + 3 : y + signalHeight - 3;
                          const x = i * sampleWidth;

                          if (i === 0) return `M ${String(x)} ${String(yPos)}`;

                          const prevValue = visibleSamples[i - 1][signal as keyof (typeof visibleSamples)[0]];
                          const prevIsHigh = prevValue === 1 || prevValue === "Z";
                          const prevYPos = prevIsHigh ? y + 3 : y + signalHeight - 3;

                          if (prevYPos !== yPos)
                            return `L ${String(x)} ${String(prevYPos)} L ${String(x)} ${String(yPos)}`;
                          return `L ${String(x)} ${String(yPos)}`;
                        })
                        .join(" ")}
                      fill="none"
                      stroke={SIGNAL_COLORS[signal]}
                      strokeWidth={1.5}
                    />
                  </g>
                );
              })}
              <line
                x1={visibleSamples.length * sampleWidth - 2}
                y1={0}
                x2={visibleSamples.length * sampleWidth - 2}
                y2={signals.length * signalHeight}
                stroke="#ffffff"
                strokeWidth={1}
                strokeDasharray="4 2"
                opacity={0.5}
              />
            </svg>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-2">
          <div className="flex items-center gap-2 mb-2">
            <span
              className={cn(
                "text-[10px] font-mono px-1.5 py-0.5 rounded",
                fsmState === "IDLE" && "bg-secondary",
                fsmState === "READ" && "bg-blue-500/20 text-blue-500",
                fsmState === "WRITE" && "bg-orange-500/20 text-orange-500",
                (fsmState === "ACTIVE" || fsmState === "PRECHARGE" || fsmState === "REFRESH") &&
                  "bg-green-500/20 text-green-500"
              )}
            >
              FSM: {fsmState}
            </span>
            <div className="flex gap-1">
              {[
                { name: "RAS", v: controlSignals.RAS_N, c: "#ef4444" },
                { name: "CAS", v: controlSignals.CAS_N, c: "#f97316" },
                { name: "WE", v: controlSignals.WE_N, c: "#eab308" },
              ].map(s => (
                <span
                  key={s.name}
                  className="text-[9px] font-mono px-1 rounded"
                  style={{
                    backgroundColor: s.v === 0 ? `${s.c}20` : undefined,
                    color: s.v === 0 ? s.c : undefined,
                  }}
                >
                  {s.name}:{s.v === 0 ? "L" : "H"}
                </span>
              ))}
            </div>
            {currentAddress && (
              <span className="text-[9px] font-mono text-muted-foreground">
                B{currentAddress.bank.toString()}/R{currentAddress.row.toString()}/C
                {currentAddress.column.toString()}
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1">
            {lifecycle.map((item, index) => {
              const isCompleted = completedLifecycleSteps.includes(item.step as Step);
              const isCurrent = currentLifecycleStep === item.step;

              return (
                <div
                  key={item.step}
                  className={cn(
                    "flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono border transition-all",
                    isCurrent && "bg-primary/20 border-primary text-primary",
                    isCompleted && "bg-muted/50 border-muted-foreground/30 text-muted-foreground",
                    !isCompleted && !isCurrent && "border-border/50 text-muted-foreground/50"
                  )}
                >
                  <span
                    className={cn(
                      "w-3 h-3 rounded-full flex items-center justify-center text-[7px]",
                      isCurrent && "bg-primary text-primary-foreground animate-pulse",
                      isCompleted && "bg-green-500/30 text-green-500",
                      !isCompleted && !isCurrent && "bg-muted"
                    )}
                  >
                    {isCompleted ? "✓" : index + 1}
                  </span>
                  {item.label}
                </div>
              );
            })}
          </div>

          {fsmState === "IDLE" && !pendingRequest && (
            <div className="mt-2 text-[10px] text-muted-foreground text-center">
              No active operation - initiate read/write from left panel
            </div>
          )}
        </div>
      )}
    </div>
  );
}
