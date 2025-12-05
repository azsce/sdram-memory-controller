import type React from "react";
import { useRef } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import { Button } from "@/src/components/ui/button";

interface BottomPanelContainerProps {
  readonly showBottomPanel: boolean;
  readonly bottomPanelHeight: number;
  readonly toggleBottomPanel: () => void;
  readonly handleBottomResizeStart: (e: React.MouseEvent) => void;
  readonly children: React.ReactNode;
}

export function BottomPanelContainer({
  showBottomPanel,
  bottomPanelHeight,
  toggleBottomPanel,
  handleBottomResizeStart,
  children,
}: BottomPanelContainerProps) {
  const bottomResizeRef = useRef<HTMLDivElement>(null);

  return (
    <div className="relative">
      {showBottomPanel && (
        <div
          ref={bottomResizeRef}
          onMouseDown={handleBottomResizeStart}
          className="absolute top-0 left-0 right-0 h-1 cursor-row-resize hover:bg-primary/50 transition-colors z-10"
        />
      )}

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
          {children}
        </div>
      )}
    </div>
  );
}
