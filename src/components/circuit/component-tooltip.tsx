"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { COMPONENT_INFO } from "./component-info";

interface ComponentTooltipProps {
  readonly componentId: string;
  readonly x: number;
  readonly y: number;
  readonly onClose: () => void;
}

const getStateForFSM = (fsmState: string) => fsmState;

const getStateForSenseAmps = (banks: Array<{ activeRow: number | null }>, currentAddress: { bank: number } | null) => {
  const activeBank = currentAddress?.bank ?? 0;
  const row = banks[activeBank]?.activeRow;
  return row !== null ? `Row ${row.toString()} Latched` : "Empty";
};

const getStateForCPU = (currentAddress: unknown) => (currentAddress ? "Active" : "Idle");

const getDefaultState = (fsmState: string) => (fsmState === "IDLE" ? "Idle" : "Active");

export function ComponentTooltip({ componentId, x, y, onClose }: ComponentTooltipProps) {
  const { fsmState, banks, currentAddress } = useSimulationStore();
  const info = COMPONENT_INFO[componentId];

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!info) {
    return null;
  }

  const getComponentState = () => {
    if (componentId === "FSM") return getStateForFSM(fsmState);
    if (componentId === "SENSE_AMPS") return getStateForSenseAmps(banks, currentAddress);
    if (componentId === "CPU") return getStateForCPU(currentAddress);
    return getDefaultState(fsmState);
  };

  return (
    <div
      className="fixed z-50 bg-popover border border-border rounded-lg shadow-lg p-3 max-w-xs animate-in fade-in-0 zoom-in-95"
      style={{
        left: Math.min(x + 10, window.innerWidth - 320),
        top: Math.min(y + 10, window.innerHeight - 150),
      }}
      onClick={e => {
        e.stopPropagation();
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-foreground">{info.name}</span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xs">
          ✕
        </button>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[10px] text-muted-foreground">State:</span>
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-primary/20 text-primary">
          {getComponentState()}
        </span>
      </div>
      <p className="text-[11px] text-muted-foreground leading-relaxed">{info.functionality}</p>
    </div>
  );
}
