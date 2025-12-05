"use client";

import { useUIStore } from "@/src/store/ui-store";
import { Button } from "@/src/components/ui/button";
import { Cpu, Activity, Waves, Bug } from "lucide-react";

export function ViewModeSelector() {
  const { viewMode, setViewMode } = useUIStore();

  return (
    <div className="flex items-center bg-muted rounded-md p-0.5">
      <Button
        variant={viewMode === "standard" ? "secondary" : "ghost"}
        size="sm"
        className="h-7 px-2"
        onClick={() => {
          setViewMode("standard");
        }}
        title="Standard View"
      >
        <Cpu className="h-4 w-4" />
      </Button>
      <Button
        variant={viewMode === "circuit" ? "secondary" : "ghost"}
        size="sm"
        className="h-7 px-2"
        onClick={() => {
          setViewMode("circuit");
        }}
        title="Circuit View"
      >
        <Activity className="h-4 w-4" />
      </Button>
      <Button
        variant={viewMode === "waveform" ? "secondary" : "ghost"}
        size="sm"
        className="h-7 px-2"
        onClick={() => {
          setViewMode("waveform");
        }}
        title="Waveform View"
      >
        <Waves className="h-4 w-4" />
      </Button>
      <Button
        variant={viewMode === "debugger" ? "secondary" : "ghost"}
        size="sm"
        className="h-7 px-2"
        onClick={() => {
          setViewMode("debugger");
        }}
        title="Debugger View"
      >
        <Bug className="h-4 w-4" />
      </Button>
    </div>
  );
}
