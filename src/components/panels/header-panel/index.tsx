"use client";

import { LogoSection } from "./logo-section";
import { PlaybackControls } from "./playback-controls";
import { ClockConfig } from "./clock-config";
import { SpeedControl } from "./speed-control";
import { BurstConfig } from "./burst-config";
import { CasLatencyConfig } from "./cas-latency-config";
import { StatusDisplay } from "./status-display";
import { ViewModeSelector } from "./view-mode-selector";
import { ToolbarActions } from "./toolbar-actions";

export function HeaderPanel() {
  return (
    <header className="h-[60px] bg-card border-b border-border px-4 flex items-center justify-between gap-4">
      {/* Left: Logo & Playback */}
      <div className="flex items-center gap-4">
        <LogoSection />
        <div className="h-6 w-px bg-border" />
        <PlaybackControls />
      </div>

      {/* Center: Clock & Timing Config */}
      <div className="flex items-center gap-4">
        <ClockConfig />
        <SpeedControl />
        <BurstConfig />
        <CasLatencyConfig />
        <StatusDisplay />
      </div>

      {/* Right: View Modes & Settings */}
      <div className="flex items-center gap-2">
        <ViewModeSelector />
        <div className="h-6 w-px bg-border" />
        <ToolbarActions />
      </div>
    </header>
  );
}
