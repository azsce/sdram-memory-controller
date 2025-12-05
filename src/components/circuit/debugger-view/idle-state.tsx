"use client";

import { Activity } from "lucide-react";

export function IdleState() {
  return (
    <div className="flex items-center justify-center gap-2 py-4 text-center text-muted-foreground">
      <Activity className="w-4 h-4" />
      <span className="text-sm">No active operation. Initiate read/write from left panel.</span>
    </div>
  );
}
