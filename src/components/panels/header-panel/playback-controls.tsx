"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { Button } from "@/src/components/ui/button";
import { Play, Pause, SkipForward, FastForward, RotateCcw } from "lucide-react";

export function PlaybackControls() {
  const { isRunning, play, pause, step, stepToNextEvent, reset } = useSimulationStore();

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          if (isRunning) {
            pause();
          } else {
            play();
          }
        }}
        className="h-8 w-8"
      >
        {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          step();
        }}
        disabled={isRunning}
        className="h-8 w-8"
        title="Step 1 Clock"
      >
        <SkipForward className="h-4 w-4" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          stepToNextEvent();
        }}
        disabled={isRunning}
        className="h-8 w-8"
        title="Step to Next Event"
      >
        <FastForward className="h-4 w-4" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          reset();
        }}
        className="h-8 w-8"
        title="Reset"
      >
        <RotateCcw className="h-4 w-4" />
      </Button>
    </div>
  );
}
