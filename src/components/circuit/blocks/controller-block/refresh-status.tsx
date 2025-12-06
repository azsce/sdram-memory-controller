"use client";

import type { RefreshState, RefreshConfig } from "@/src/lib/types";

interface RefreshStatusProps {
  readonly refreshState: RefreshState;
  readonly refreshConfig: RefreshConfig;
}

const TRIGGER_METHOD_LABELS: Record<string, string> = {
  RAS_ONLY: "RAS-Only",
  CBR: "CBR",
  HIDDEN: "Hidden",
};

const SCHEDULE_METHOD_LABELS: Record<string, string> = {
  BURST: "Burst",
  DISTRIBUTED: "Distributed",
};

function getRefreshPhaseLabel(phase: RefreshState["refreshPhase"]): string {
  const labels: Record<RefreshState["refreshPhase"], string> = {
    IDLE: "Idle",
    PRECHARGE: "Precharge",
    REFRESHING: "Refreshing",
    COMPLETING: "Completing",
  };
  return labels[phase];
}

function getPhaseColor(phase: RefreshState["refreshPhase"], isRefreshing: boolean): string {
  if (!isRefreshing && phase === "IDLE") return "#6b7280"; // gray
  if (phase === "REFRESHING") return "#22c55e"; // green
  if (phase === "PRECHARGE") return "#f59e0b"; // amber
  if (phase === "COMPLETING") return "#3b82f6"; // blue
  return "#6b7280"; // gray default
}

export function RefreshStatus({ refreshState, refreshConfig }: RefreshStatusProps) {
  const phaseLabel = getRefreshPhaseLabel(refreshState.refreshPhase);
  const phaseColor = getPhaseColor(refreshState.refreshPhase, refreshState.isRefreshing);
  const triggerLabel = TRIGGER_METHOD_LABELS[refreshConfig.triggerMethod];
  const scheduleLabel = SCHEDULE_METHOD_LABELS[refreshConfig.scheduleMethod];

  return (
    <g>
      {/* Section Header */}
      <text x="0" y="0" fontSize="9" fontWeight="600" fill="#374151" className="select-none">
        Refresh Status
      </text>

      {/* Status Background */}
      <rect x="0" y="6" width="130" height="58" rx="3" fill="#f9fafb" stroke="#e5e7eb" strokeWidth="0.5" />

      {/* Current State */}
      <text x="6" y="18" fontSize="7" fill="#6b7280" className="select-none">
        State:
      </text>
      <text x="36" y="18" fontSize="7" fontWeight="500" fill={phaseColor} className="select-none">
        {phaseLabel}
      </text>

      {/* Refreshing Indicator */}
      {refreshState.isRefreshing && (
        <circle cx="122" cy="15" r="3" fill="#22c55e">
          <animate attributeName="opacity" values="1;0.4;1" dur="1s" repeatCount="indefinite" />
        </circle>
      )}

      {/* Trigger Method */}
      <text x="6" y="30" fontSize="7" fill="#6b7280" className="select-none">
        Trigger:
      </text>
      <text x="36" y="30" fontSize="7" fontWeight="500" fill="#374151" className="select-none">
        {triggerLabel}
      </text>

      {/* Schedule Method */}
      <text x="6" y="42" fontSize="7" fill="#6b7280" className="select-none">
        Schedule:
      </text>
      <text x="42" y="42" fontSize="7" fontWeight="500" fill="#374151" className="select-none">
        {scheduleLabel}
      </text>

      {/* Completed Count */}
      <text x="6" y="54" fontSize="7" fill="#6b7280" className="select-none">
        Completed:
      </text>
      <text x="48" y="54" fontSize="7" fontWeight="500" fill="#374151" className="select-none">
        {refreshState.totalRefreshesCompleted}
      </text>
    </g>
  );
}
