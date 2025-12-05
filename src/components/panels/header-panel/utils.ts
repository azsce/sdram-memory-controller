import type { FSMState } from "@/src/lib/types";

const FSM_STATE_CLASSES: Record<FSMState, string> = {
  IDLE: "bg-secondary text-secondary-foreground",
  ACTIVE: "bg-green-500/20 text-green-500",
  READ: "bg-blue-500/20 text-blue-500",
  BURST_READ: "bg-blue-500/20 text-blue-500",
  WRITE: "bg-orange-500/20 text-orange-500",
  BURST_WRITE: "bg-orange-500/20 text-orange-500",
  PRECHARGE: "bg-yellow-500/20 text-yellow-500",
  REFRESH: "bg-red-500/20 text-red-500",
  HIDDEN_REFRESH: "bg-red-500/20 text-red-500",
};

// Get FSM state styling classes
export function getFsmStateClasses(fsmState: FSMState): string {
  return FSM_STATE_CLASSES[fsmState] || "bg-secondary text-secondary-foreground";
}
