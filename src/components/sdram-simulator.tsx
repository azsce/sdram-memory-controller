"use client";

import type React from "react";

import { useEffect, useRef, useCallback } from "react";
import { useSimulationStore } from "@/src/store/simulation-store";
import { useUIStore } from "@/src/store/ui-store";
import { HeaderPanel } from "@/src/components/panels/header-panel";
import { LeftPanel } from "@/src/components/panels/left-panel";
import { RightPanel } from "@/src/components/panels/right-panel";
import { BottomPanel } from "@/src/components/panels/bottom-panel";
import { cn } from "@/src/lib/utils";
import { PanelLeftClose, PanelLeft, ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "@/src/components/ui/button";

export function SDRAMSimulator() {
  const { isRunning, speed, advanceTick } = useSimulationStore();
  const {
    theme,
    showBottomPanel,
    bottomPanelHeight,
    leftPanelCollapsed,
    leftPanelWidth,
    setLeftPanelWidth,
    setBottomPanelHeight,
    toggleLeftPanel,
    toggleBottomPanel,
    setIsCtrlPressed,
  } = useUIStore();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const leftResizeRef = useRef<HTMLDivElement>(null);
  const bottomResizeRef = useRef<HTMLDivElement>(null);
  const isResizingLeft = useRef(false);
  const isResizingBottom = useRef(false);

  // Simulation loop
  useEffect(() => {
    if (isRunning) {
      const tickInterval = 100 / speed;
      intervalRef.current = setInterval(() => {
        advanceTick();
      }, tickInterval);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, speed, advanceTick]);

  // Apply theme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Control") setIsCtrlPressed(true);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Control") setIsCtrlPressed(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [setIsCtrlPressed]);

  const handleLeftResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizingLeft.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }, []);

  const handleBottomResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizingBottom.current = true;
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizingLeft.current) {
        setLeftPanelWidth(e.clientX);
      }
      if (isResizingBottom.current) {
        const newHeight = window.innerHeight - e.clientY - 48; // Account for header
        setBottomPanelHeight(newHeight);
      }
    };

    const handleMouseUp = () => {
      isResizingLeft.current = false;
      isResizingBottom.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [setLeftPanelWidth, setBottomPanelHeight]);

  return (
    <div
      className={cn("h-screen w-screen flex flex-col overflow-hidden", "bg-background text-foreground")}
      suppressHydrationWarning
    >
      {/* Header */}
      <HeaderPanel />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <div
          className={cn(
            "relative flex transition-all duration-200 border-r border-border",
            leftPanelCollapsed ? "w-0" : ""
          )}
          style={{ width: leftPanelCollapsed ? 0 : leftPanelWidth }}
        >
          {!leftPanelCollapsed && (
            <>
              <LeftPanel />
              {/* Resize handle */}
              <div
                ref={leftResizeRef}
                onMouseDown={handleLeftResizeStart}
                className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-primary/50 transition-colors z-10"
              />
            </>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="absolute left-0 top-1/2 -translate-y-1/2 z-20 h-12 w-5 rounded-l-none bg-card border border-l-0 border-border hover:bg-muted"
          style={{ left: leftPanelCollapsed ? 0 : leftPanelWidth }}
          onClick={toggleLeftPanel}
        >
          {leftPanelCollapsed ? <PanelLeft className="h-3 w-3" /> : <PanelLeftClose className="h-3 w-3" />}
        </Button>

        {/* Right Panel (Circuit View) */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className={cn("flex-1 overflow-hidden", showBottomPanel ? "" : "h-full")}>
            <RightPanel />
          </div>

          <div className="relative">
            {/* Resize handle */}
            {showBottomPanel && (
              <div
                ref={bottomResizeRef}
                onMouseDown={handleBottomResizeStart}
                className="absolute top-0 left-0 right-0 h-1 cursor-row-resize hover:bg-primary/50 transition-colors z-10"
              />
            )}

            {/* Collapse button */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute -top-5 left-1/2 -translate-x-1/2 z-20 h-5 w-12 rounded-b-none bg-card border border-b-0 border-border hover:bg-muted"
              onClick={toggleBottomPanel}
            >
              {showBottomPanel ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
            </Button>

            {showBottomPanel && (
              <div className="border-t border-border" style={{ height: bottomPanelHeight }}>
                <BottomPanel />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
