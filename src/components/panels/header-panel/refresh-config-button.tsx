"use client";

import { Button } from "@/src/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/src/components/ui/tooltip";
import { RefreshCw } from "lucide-react";

interface RefreshConfigButtonProps {
  /** Current simulation tick - button enabled only when tick === 0 */
  readonly tick: number;
  /** Callback when button is clicked */
  readonly onClick: () => void;
}

/**
 * Refresh Configuration Button Component
 * 
 * Displays a button to open the refresh configuration dialog.
 * The button is only enabled when the simulation is at tick 0 (not started or reset).
 * When disabled, shows a tooltip explaining why.
 * 
 * Requirements: 3.1-3.3
 * - 3.1: WHEN tick is 0, THE Header_Panel SHALL display an enabled "Refresh Config" button
 * - 3.2: WHEN tick > 0, THE Header_Panel SHALL display a disabled "Refresh Config" button
 * - 3.3: WHEN user hovers over disabled button, THE Tooltip SHALL display explanation
 */
export function RefreshConfigButton({ tick, onClick }: RefreshConfigButtonProps) {
  const isEnabled = tick === 0;

  const button = (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8"
      onClick={onClick}
      disabled={!isEnabled}
      aria-label="Refresh Configuration"
    >
      <RefreshCw className="h-4 w-4" />
    </Button>
  );

  // When disabled, wrap in tooltip to explain why
  if (!isEnabled) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="inline-flex">{button}</span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Reset simulation (tick to 0) to change refresh configuration</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // When enabled, show simple tooltip with button name
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{button}</TooltipTrigger>
        <TooltipContent>
          <p>Refresh Configuration</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
