"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { useUIStore } from "@/src/store/ui-store";
import { HeaderPanel } from "@/src/components/panels/header-panel";
import { LeftPanel } from "@/src/components/panels/left-panel";
import { RightPanel } from "@/src/components/panels/right-panel";
import { BottomPanel } from "@/src/components/panels/bottom-panel";
import { cn } from "@/src/lib/utils";
import { useSimulationLoop } from "./hooks/use-simulation-loop";
import { useTheme } from "./hooks/use-theme";
import { useKeyboardShortcuts } from "./hooks/use-keyboard-shortcuts";
import { useResizeHandlers } from "./hooks/use-resize-handlers";
import { LeftPanelContainer } from "./components/left-panel-container";
import { BottomPanelContainer } from "./components/bottom-panel-container";

export function SDRAMSimulator() {
  const { isRunning, speed, advanceTick } = useSimulationStore();
  const { theme, showBottomPanel, bottomPanelHeight, leftPanelCollapsed, leftPanelWidth, toggleBottomPanel } =
    useUIStore();

  useSimulationLoop(isRunning, speed, advanceTick);
  useTheme(theme);
  useKeyboardShortcuts();
  const { handleLeftResizeStart, handleBottomResizeStart } = useResizeHandlers();

  return (
    <div
      className={cn("h-screen w-screen flex flex-col overflow-hidden", "bg-background text-foreground")}
      suppressHydrationWarning
    >
      <HeaderPanel />

      <div className="flex-1 flex overflow-hidden">
        <LeftPanelContainer
          leftPanelCollapsed={leftPanelCollapsed}
          leftPanelWidth={leftPanelWidth}
          handleLeftResizeStart={handleLeftResizeStart}
        >
          <LeftPanel />
        </LeftPanelContainer>

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className={cn("flex-1 overflow-hidden", showBottomPanel ? "" : "h-full")}>
            <RightPanel />
          </div>

          <BottomPanelContainer
            showBottomPanel={showBottomPanel}
            bottomPanelHeight={bottomPanelHeight}
            toggleBottomPanel={toggleBottomPanel}
            handleBottomResizeStart={handleBottomResizeStart}
          >
            <BottomPanel />
          </BottomPanelContainer>
        </div>
      </div>
    </div>
  );
}
