"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { cn } from "@/src/lib/utils";
import type { ReadLifecycleStep, WriteLifecycleStep } from "@/src/lib/types";
import { CheckCircle2, Circle, Activity, RefreshCw } from "lucide-react";

const READ_LIFECYCLE: { step: ReadLifecycleStep; label: string; code: string; component: string }[] = [
  { step: "REQ_GEN", label: "Request Gen", code: "REQ", component: "CPU" },
  { step: "ADDR_LATCH", label: "Addr Latch", code: "LAT", component: "ADDR_REG" },
  { step: "ROW_MUX", label: "Row Mux", code: "MUX", component: "ROW_MUX" },
  { step: "RAS_ASSERT", label: "RAS Assert", code: "RAS", component: "ROW_DEC" },
  { step: "CELL_ACCESS", label: "Cell Access", code: "CEL", component: "MEM_ARR" },
  { step: "SENSE_AMP", label: "Sense Amp", code: "AMP", component: "SENSE" },
  { step: "COL_LOAD", label: "Col Load", code: "COL", component: "COL_CNT" },
  { step: "CAS_ASSERT", label: "CAS Assert", code: "CAS", component: "COL_DEC" },
  { step: "DATA_LATCH", label: "Data Latch", code: "DAT", component: "DOUT_REG" },
  { step: "BUS_DRIVE", label: "Bus Drive", code: "BUS", component: "CPU" },
];

const WRITE_LIFECYCLE: { step: WriteLifecycleStep; label: string; code: string; component: string }[] = [
  { step: "REQ_GEN", label: "Request Gen", code: "REQ", component: "CPU" },
  { step: "DATA_LATCH", label: "Data Latch", code: "LAT", component: "DIN_REG" },
  { step: "RAS_ASSERT", label: "RAS Assert", code: "RAS", component: "ROW_DEC" },
  { step: "WE_ASSERT", label: "WE Assert", code: "WE", component: "FSM" },
  { step: "COL_GATE", label: "Col Gate", code: "COL", component: "COL_DEC" },
  { step: "OVERWRITE", label: "Overwrite", code: "OVR", component: "SENSE" },
  { step: "CELL_CHARGE", label: "Cell Charge", code: "CHG", component: "MEM_ARR" },
];

const HIDDEN_REFRESH_LIFECYCLE = [
  { step: "CAS_HOLD", label: "CAS Hold Low", code: "CAS", component: "CTRL" },
  { step: "RAS_CYCLE", label: "RAS Cycle", code: "RAS", component: "ROW_DEC" },
  { step: "ROW_REFRESH", label: "Row Refresh", code: "REF", component: "SENSE" },
  { step: "RAS_HIGH", label: "RAS High", code: "RHI", component: "CTRL" },
  { step: "NEXT_ROW", label: "Next Row", code: "NXT", component: "REF_CNT" },
];

export function DebuggerView() {
  const {
    fsmState,
    pendingRequest,
    currentLifecycleStep,
    completedLifecycleSteps,
    controlSignals,
    tick,
    currentAddress,
    dataOutputRegister,
    dataInputRegister,
    banks,
    hiddenRefresh,
    totalRowsToRefresh,
  } = useSimulationStore();

  const isReadOperation = pendingRequest?.type === "READ" || fsmState === "READ";
  const isHiddenRefresh = fsmState === "HIDDEN_REFRESH";
  const lifecycle = isReadOperation ? READ_LIFECYCLE : WRITE_LIFECYCLE;
  const activeBank = currentAddress?.bank ?? 0;
  const senseAmpState = banks[activeBank]?.activeRow;

  const getOperationType = () => {
    if (isHiddenRefresh) return "Hidden Refresh";
    if (isReadOperation) return "Read";
    return "Write";
  };

  return (
    <div className="w-full h-full p-3 overflow-auto">
      <div className="space-y-3">
        {/* Header - Compact */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">Lifecycle Debugger</span>
            <span className="text-[10px] text-muted-foreground">({getOperationType()})</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded">T:{tick}</span>
            <span
              className={cn(
                "text-[10px] font-mono px-1.5 py-0.5 rounded",
                fsmState === "IDLE" && "bg-secondary text-secondary-foreground",
                fsmState === "ACTIVE" && "bg-green-500/20 text-green-500",
                fsmState === "READ" && "bg-blue-500/20 text-blue-500",
                fsmState === "WRITE" && "bg-orange-500/20 text-orange-500",
                fsmState === "PRECHARGE" && "bg-yellow-500/20 text-yellow-500",
                fsmState === "REFRESH" && "bg-red-500/20 text-red-500",
                fsmState === "HIDDEN_REFRESH" && "bg-purple-500/20 text-purple-400"
              )}
            >
              {fsmState}
            </span>
          </div>
        </div>

        {/* Control Signals - Single Row */}
        <div className="flex items-center gap-1 flex-wrap">
          {[
            { name: "RAS", value: controlSignals.RAS_N, color: "#ef4444" },
            { name: "CAS", value: controlSignals.CAS_N, color: "#f97316" },
            { name: "WE", value: controlSignals.WE_N, color: "#eab308" },
            { name: "CS", value: controlSignals.CS_N, color: "#8b5cf6" },
          ].map(signal => (
            <div
              key={signal.name}
              className={cn(
                "flex items-center gap-1 px-1.5 py-0.5 rounded border text-[10px] font-mono",
                signal.value === 0 ? "border-current bg-current/10" : "border-border bg-muted/50"
              )}
              style={{ borderColor: signal.value === 0 ? signal.color : undefined }}
            >
              <span className="text-muted-foreground">{signal.name}:</span>
              <span style={{ color: signal.value === 0 ? signal.color : undefined }}>
                {signal.value === 0 ? "0" : "1"}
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
              {senseAmpState !== null ? `R${senseAmpState.toString()}` : "-"}
            </span>
          </div>
        </div>

        {/* Address/Data - Single Row */}
        {currentAddress && (
          <div className="flex items-center gap-2 text-[10px] font-mono bg-muted/30 px-2 py-1 rounded">
            <span className="text-blue-400">
              ADDR:0x{currentAddress.fullAddress.toString(16).padStart(8, "0").toUpperCase()}
            </span>
            <span className="text-muted-foreground">
              B{String(currentAddress.bank)}/R{String(currentAddress.row)}/C{String(currentAddress.column)}
            </span>
            <span className="text-muted-foreground">|</span>
            <span className="text-green-400">IN:0x{dataInputRegister.toString(16).padStart(2, "0").toUpperCase()}</span>
            <span className="text-orange-400">
              OUT:0x{dataOutputRegister.toString(16).padStart(2, "0").toUpperCase()}
            </span>
          </div>
        )}

        {/* Hidden Refresh Progress */}
        {isHiddenRefresh && (
          <div className="p-2 bg-purple-500/10 border border-purple-500/30 rounded space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-purple-400 font-medium flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Hidden Refresh (CAS-before-RAS)
              </span>
              <span className="font-mono text-purple-300">
                {hiddenRefresh.rowsRefreshed.toString()}/{totalRowsToRefresh.toString()} rows
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="flex-1 h-1 bg-purple-900/50 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 transition-all duration-150"
                  style={{ width: `${(hiddenRefresh.rowsRefreshed / totalRowsToRefresh) * 100}%` }}
                />
              </div>
            </div>
            {hiddenRefresh.priorReadDataValid && (
              <div className="text-[9px] text-green-400">
                Prior read data valid: 0x
                {(hiddenRefresh.priorReadData ?? 0).toString(16).padStart(2, "0").toUpperCase()}
              </div>
            )}

            {/* Hidden Refresh Steps - Compact */}
            <div className="mt-2 space-y-0.5">
              {HIDDEN_REFRESH_LIFECYCLE.map((item, index) => {
                const isRasCycling = controlSignals.RAS_N === 0;
                let currentStep = 4;
                if (isRasCycling) {
                  currentStep = 1;
                } else if (hiddenRefresh.cyclesRemaining > 0) {
                  currentStep = 0;
                }
                const isCompleted = index < currentStep;
                const isCurrent = index === currentStep;

                const getStepIcon = () => {
                  if (isCompleted) {
                    return <CheckCircle2 className="w-3 h-3 text-purple-400" />;
                  }
                  if (isCurrent) {
                    return <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />;
                  }
                  return <Circle className="w-3 h-3 text-muted-foreground" />;
                };

                return (
                  <div
                    key={item.step}
                    className={cn(
                      "flex items-center gap-2 px-2 py-0.5 rounded text-[10px]",
                      isCurrent && "bg-purple-500/20",
                      isCompleted && "opacity-50"
                    )}
                  >
                    <span className="w-3 flex-shrink-0">{getStepIcon()}</span>
                    <span className={cn("w-4 font-mono", isCurrent ? "text-purple-400" : "text-muted-foreground")}>
                      {index + 1}
                    </span>
                    <span className={cn("flex-1", isCurrent ? "text-purple-300" : "text-muted-foreground")}>
                      {item.label}
                    </span>
                    <span className="font-mono text-muted-foreground text-[9px]">{item.code}</span>
                    <span className="font-mono text-muted-foreground text-[9px] w-12 text-right">{item.component}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Lifecycle Steps - Compact Single-Line */}
        {!isHiddenRefresh && (fsmState !== "IDLE" || pendingRequest) && (
          <div className="space-y-0.5">
            {lifecycle.map((item, index) => {
              const isCompleted = completedLifecycleSteps.includes(item.step);
              const isCurrent = currentLifecycleStep === item.step;
              const isPending = !isCompleted && !isCurrent;

              const getLifecycleIcon = () => {
                if (isCompleted) {
                  return <CheckCircle2 className="w-3 h-3 text-green-500" />;
                }
                if (isCurrent) {
                  return <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />;
                }
                return <Circle className="w-3 h-3 text-muted-foreground" />;
              };

              return (
                <div
                  key={item.step}
                  className={cn(
                    "flex items-center gap-2 px-2 py-0.5 rounded text-[10px]",
                    isCurrent && "bg-primary/10",
                    isCompleted && "opacity-50",
                    isPending && "opacity-30"
                  )}
                >
                  <span className="w-3 flex-shrink-0">{getLifecycleIcon()}</span>
                  <span className={cn("w-4 font-mono", isCurrent ? "text-primary" : "text-muted-foreground")}>
                    {index + 1}
                  </span>
                  <span className={cn("flex-1", isCurrent ? "text-foreground font-medium" : "text-muted-foreground")}>
                    {item.label}
                  </span>
                  <span className="font-mono text-muted-foreground text-[9px]">{item.code}</span>
                  <span className="font-mono text-muted-foreground text-[9px] w-12 text-right">{item.component}</span>
                  {isCurrent && <span className="text-[8px] bg-primary text-primary-foreground px-1 rounded">NOW</span>}
                </div>
              );
            })}
          </div>
        )}

        {/* No Operation State - Compact */}
        {fsmState === "IDLE" && !pendingRequest && !isHiddenRefresh && (
          <div className="flex items-center justify-center gap-2 py-4 text-center text-muted-foreground">
            <Activity className="w-4 h-4" />
            <span className="text-sm">No active operation. Initiate read/write from left panel.</span>
          </div>
        )}
      </div>
    </div>
  );
}
