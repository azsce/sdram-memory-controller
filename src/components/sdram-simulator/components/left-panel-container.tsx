import type React from "react";
import { useRef } from "react";
import { useUIStore } from "@/src/store/ui-store";
import { cn } from "@/src/lib/utils";
import { PanelLeftClose, PanelLeft } from "lucide-react";
import { Button } from "@/src/components/ui/button";

interface LeftPanelContainerProps {
  readonly leftPanelCollapsed: boolean;
  readonly leftPanelWidth: number;
  readonly handleLeftResizeStart: (e: React.MouseEvent) => void;
  readonly children: React.ReactNode;
}

export function LeftPanelContainer({
  leftPanelCollapsed,
  leftPanelWidth,
  handleLeftResizeStart,
  children,
}: LeftPanelContainerProps) {
  const { toggleLeftPanel } = useUIStore();
  const leftResizeRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <div
        className={cn(
          "relative flex transition-all duration-200 border-r border-border",
          leftPanelCollapsed ? "w-0" : ""
        )}
        style={{ width: leftPanelCollapsed ? 0 : leftPanelWidth }}
      >
        {!leftPanelCollapsed && (
          <>
            {children}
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
    </>
  );
}
