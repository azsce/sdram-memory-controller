"use client";

import { useUIStore } from "@/src/store/ui-store";
import { Button } from "@/src/components/ui/button";
import { Moon, Sun, Settings, BarChart3, HelpCircle } from "lucide-react";

export function ToolbarActions() {
  const { theme, toggleTheme } = useUIStore();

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
  );
}
