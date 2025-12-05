import type { FSMState } from "@/src/lib/types";

export function getOperationType(isHiddenRefresh: boolean, isReadOperation: boolean): string {
  if (isHiddenRefresh) return "Hidden Refresh";
  if (isReadOperation) return "Read";
  return "Write";
}

export function getFsmStateClassName(fsmState: FSMState): string {
  const stateMap: Record<FSMState, string> = {
    IDLE: "bg-secondary text-secondary-foreground",
    ACTIVE: "bg-green-500/20 text-green-500",
    READ: "bg-blue-500/20 text-blue-500",
    WRITE: "bg-orange-500/20 text-orange-500",
    BURST_READ: "bg-blue-500/20 text-blue-500",
    BURST_WRITE: "bg-orange-500/20 text-orange-500",
    PRECHARGE: "bg-yellow-500/20 text-yellow-500",
    REFRESH: "bg-red-500/20 text-red-500",
    HIDDEN_REFRESH: "bg-purple-500/20 text-purple-400",
  };
  return stateMap[fsmState] || "";
}
