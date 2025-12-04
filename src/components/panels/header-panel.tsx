"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { useUIStore } from "@/src/store/ui-store";
import { Button } from "@/src/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import {
  Play,
  Pause,
  SkipForward,
  FastForward,
  RotateCcw,
  Settings,
  BarChart3,
  HelpCircle,
  Moon,
  Sun,
  Cpu,
  Activity,
  Waves,
  Bug,
} from "lucide-react";
import { cn } from "@/src/lib/utils";

export function HeaderPanel() {
  const {
    isRunning,
    tick,
    clockFrequency,
    speed,
    fsmState,
    play,
    pause,
    step,
    stepToNextEvent,
    reset,
    setSpeed,
    setClockFrequency,
    burstLength,
    setBurstLength,
    timingConfig,
    setTimingConfig,
  } = useSimulationStore();

  const { theme, toggleTheme, viewMode, setViewMode } = useUIStore();

  return (
    <header className="h-[60px] bg-card border-b border-border px-4 flex items-center justify-between gap-4">
      {/* Left: Logo & Playback */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-6 h-6 text-primary" />
          <span className="font-bold text-lg">SDRAM-Sim</span>
        </div>

        <div className="h-6 w-px bg-border" />

        {/* Playback Controls */}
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
      </div>

      {/* Center: Clock & Timing Config */}
      <div className="flex items-center gap-4">
        {/* Clock Display */}
        <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-md">
          <span className="text-xs text-muted-foreground">CLK:</span>
          <Select
            value={clockFrequency.toString()}
            onValueChange={v => {
              setClockFrequency(Number(v));
            }}
          >
            <SelectTrigger className="h-6 w-24 text-xs border-0 bg-transparent">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="100">100 MHz</SelectItem>
              <SelectItem value="133">133 MHz</SelectItem>
              <SelectItem value="166">166 MHz</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Speed Control */}
        <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-md">
          <span className="text-xs text-muted-foreground">Speed:</span>
          <Select
            value={speed.toString()}
            onValueChange={v => {
              setSpeed(Number(v));
            }}
          >
            <SelectTrigger className="h-6 w-16 text-xs border-0 bg-transparent">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0.5">0.5x</SelectItem>
              <SelectItem value="1">1x</SelectItem>
              <SelectItem value="2">2x</SelectItem>
              <SelectItem value="5">5x</SelectItem>
              <SelectItem value="10">10x</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Burst Length */}
        <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-md">
          <span className="text-xs text-muted-foreground">Burst:</span>
          <Select
            value={burstLength.toString()}
            onValueChange={v => {
              setBurstLength(Number(v));
            }}
          >
            <SelectTrigger className="h-6 w-14 text-xs border-0 bg-transparent">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1</SelectItem>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="4">4</SelectItem>
              <SelectItem value="8">8</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* CAS Latency */}
        <div className="flex items-center gap-2 bg-muted px-3 py-1.5 rounded-md">
          <span className="text-xs text-muted-foreground">CL:</span>
          <Select
            value={timingConfig.CL.toString()}
            onValueChange={v => {
              setTimingConfig({ CL: Number(v) });
            }}
          >
            <SelectTrigger className="h-6 w-12 text-xs border-0 bg-transparent">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2">2</SelectItem>
              <SelectItem value="3">3</SelectItem>
              <SelectItem value="4">4</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tick Counter & FSM State */}
        <div className="flex items-center gap-3 px-3 py-1.5 bg-muted/50 rounded-md">
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Tick:</span>
            <span className="text-sm font-mono font-medium">{tick}</span>
          </div>
          <div className="h-4 w-px bg-border" />
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-muted-foreground">FSM:</span>
            <span
              className={cn(
                "text-xs font-mono px-1.5 py-0.5 rounded",
                fsmState === "IDLE" && "bg-secondary text-secondary-foreground",
                fsmState === "ACTIVE" && "bg-green-500/20 text-green-500",
                fsmState === "READ" && "bg-blue-500/20 text-blue-500",
                fsmState === "WRITE" && "bg-orange-500/20 text-orange-500",
                fsmState === "PRECHARGE" && "bg-yellow-500/20 text-yellow-500",
                fsmState === "REFRESH" && "bg-red-500/20 text-red-500"
              )}
            >
              {fsmState}
            </span>
          </div>
        </div>
      </div>

      {/* Right: View Modes & Settings */}
      <div className="flex items-center gap-2">
        {/* View Mode Toggles */}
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

        <div className="h-6 w-px bg-border" />

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            toggleTheme();
          }}
          className="h-8 w-8"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>

        {/* Settings & Help */}
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Settings className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <BarChart3 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <HelpCircle className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
