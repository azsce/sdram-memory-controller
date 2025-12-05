import { cn } from "@/src/lib/utils";
import type { FSMState, ControlSignals, DecomposedAddress, MemoryRequest } from "@/src/lib/types";
import { LifecycleStep } from "./lifecycle-step";
import { getFsmStateClass } from "./utils";
import type { Step } from "./types";
import { READ_STEPS, WRITE_STEPS } from "./constants";

const CONTROL_SIGNALS = [
  { name: "RAS", key: "RAS_N" as const, color: "#ef4444" },
  { name: "CAS", key: "CAS_N" as const, color: "#f97316" },
  { name: "WE", key: "WE_N" as const, color: "#eab308" },
] as const;

interface DebugViewProps {
  readonly fsmState: FSMState;
  readonly controlSignals: ControlSignals;
  readonly currentAddress: DecomposedAddress | null;
  readonly lifecycle: typeof READ_STEPS | typeof WRITE_STEPS;
  readonly completedLifecycleSteps: Step[];
  readonly currentLifecycleStep: Step | null;
  readonly pendingRequest: MemoryRequest | null;
}

export function DebugView({
  fsmState,
  controlSignals,
  currentAddress,
  lifecycle,
  completedLifecycleSteps,
  currentLifecycleStep,
  pendingRequest,
}: DebugViewProps) {
  return (
    <div className="flex-1 overflow-auto p-2">
      <div className="flex items-center gap-2 mb-2">
        <span className={cn("text-[10px] font-mono px-1.5 py-0.5 rounded", getFsmStateClass(fsmState))}>
          FSM: {fsmState}
        </span>
        <div className="flex gap-1">
          {CONTROL_SIGNALS.map(s => (
            <span
              key={s.name}
              className="text-[9px] font-mono px-1 rounded"
              style={{
                backgroundColor: controlSignals[s.key] === 0 ? `${s.color}20` : undefined,
                color: controlSignals[s.key] === 0 ? s.color : undefined,
              }}
            >
              {s.name}:{controlSignals[s.key] === 0 ? "L" : "H"}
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
            <LifecycleStep key={item.step} item={item} index={index} isCompleted={isCompleted} isCurrent={isCurrent} />
          );
        })}
      </div>

      {fsmState === "IDLE" && !pendingRequest && (
        <div className="mt-2 text-[10px] text-muted-foreground text-center">
          No active operation - initiate read/write from left panel
        </div>
      )}
    </div>
  );
}
