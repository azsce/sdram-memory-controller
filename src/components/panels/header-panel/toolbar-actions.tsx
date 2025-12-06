"use client";

import { useState, useCallback } from "react";
import { useUIStore } from "@/src/store/ui-store";
import { useSimulationStore } from "@/src/store/simulation-store";
import { Button } from "@/src/components/ui/button";
import { Moon, Sun, Settings, BarChart3, HelpCircle } from "lucide-react";
import { RefreshConfigButton } from "./refresh-config-button";
import { RefreshConfigDialog } from "./refresh-config-dialog";

/**
 * Toolbar Actions Component
 * 
 * Contains utility buttons for the header panel including:
 * - Theme toggle (light/dark)
 * - Refresh configuration (Requirements 3.1-3.3, 3.12-3.13)
 * - Settings, analytics, and help buttons
 */
export function ToolbarActions() {
  const { theme, toggleTheme } = useUIStore();
  const { tick, refreshConfig, setRefreshConfig } = useSimulationStore();
  
  // Dialog open state for refresh configuration
  const [isRefreshDialogOpen, setIsRefreshDialogOpen] = useState(false);

  const handleOpenRefreshDialog = useCallback(() => {
    setIsRefreshDialogOpen(true);
  }, []);

  const handleCloseRefreshDialog = useCallback(() => {
    setIsRefreshDialogOpen(false);
  }, []);

  return (
    <div className="flex items-center gap-2">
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

      {/* Refresh Configuration Button - Requirements 3.1-3.3 */}
      <RefreshConfigButton tick={tick} onClick={handleOpenRefreshDialog} />

      <Button variant="ghost" size="icon" className="h-8 w-8">
        <Settings className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8">
        <BarChart3 className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8">
        <HelpCircle className="h-4 w-4" />
      </Button>

      {/* Refresh Configuration Dialog - Requirements 3.4-3.11 */}
      <RefreshConfigDialog
        isOpen={isRefreshDialogOpen}
        onClose={handleCloseRefreshDialog}
        currentConfig={refreshConfig}
        onSave={setRefreshConfig}
      />
    </div>
  );
}
