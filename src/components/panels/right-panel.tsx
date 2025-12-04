"use client";

import type React from "react";
import { useRef, useState, useCallback } from "react";
import { useUIStore } from "@/src/store/ui-store";
import { Button } from "@/src/components/ui/button";
import { CircuitView } from "@/src/components/circuit/circuit-view";
import { DebuggerView } from "@/src/components/circuit/debugger-view";
import { cn } from "@/src/lib/utils";
import { ZoomIn, ZoomOut, Maximize } from "lucide-react";

function getCursorClass(isDragging: boolean, isCtrlPressed: boolean): string {
  if (isDragging) return "cursor-grabbing";
  if (isCtrlPressed) return "cursor-help";
  return "cursor-grab";
}

export function RightPanel() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { viewMode, zoomLevel, panOffset, zoomIn, zoomOut, resetZoom, setPanOffset, isCtrlPressed } = useUIStore();
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 0 && !isCtrlPressed) {
        // Don't drag when Ctrl pressed
        setIsDragging(true);
        setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      }
    },
    [panOffset, isCtrlPressed]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isDragging) {
        setPanOffset({
          x: e.clientX - dragStart.x,
          y: e.clientY - dragStart.y,
        });
      }
    },
    [isDragging, dragStart, setPanOffset]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        if (e.deltaY < 0) {
          zoomIn();
        } else {
          zoomOut();
        }
      }
    },
    [zoomIn, zoomOut]
  );

  return (
    <div className="h-full flex flex-col overflow-hidden bg-background">
      {/* Toolbar */}
      <div className="h-8 border-b border-border px-2 flex items-center justify-between bg-card">
        <span className="text-xs font-medium">{viewMode === "debugger" ? "Lifecycle Debugger" : "Circuit View"}</span>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => {
              zoomOut();
            }}
          >
            <ZoomOut className="h-3 w-3" />
          </Button>
          <span className="text-[10px] text-muted-foreground w-10 text-center">{zoomLevel.toString()}%</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => {
              zoomIn();
            }}
          >
            <ZoomIn className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={() => {
              resetZoom();
            }}
          >
            <Maximize className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Circuit Canvas */}
      <div
        ref={containerRef}
        className={cn("flex-1 overflow-hidden transition-cursor", getCursorClass(isDragging, isCtrlPressed))}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <div
          className="w-full h-full"
          style={{
            transform: `scale(${(zoomLevel / 100).toString()}) translate(${panOffset.x.toString()}px, ${panOffset.y.toString()}px)`,
            transformOrigin: "center center",
          }}
        >
          {viewMode === "debugger" ? <DebuggerView /> : <CircuitView />}
        </div>
      </div>
    </div>
  );
}
