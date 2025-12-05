import { cn } from "@/src/lib/utils";
import { Activity, Waves } from "lucide-react";

interface PanelTabsProps {
  readonly activeTab: "waveform" | "debug";
  readonly onTabChange: (tab: "waveform" | "debug") => void;
  readonly tick: number;
}

export function PanelTabs({ activeTab, onTabChange, tick }: PanelTabsProps) {
  return (
    <div className="h-7 border-b border-border px-2 flex items-center gap-2">
      <button
        onClick={() => {
          onTabChange("waveform");
        }}
        className={cn(
          "flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium transition-colors",
          activeTab === "waveform"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Waves className="w-3 h-3" />
        Waveform
      </button>
      <button
        onClick={() => {
          onTabChange("debug");
        }}
        className={cn(
          "flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium transition-colors",
          activeTab === "debug" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Activity className="w-3 h-3" />
        Debug
      </button>
      <div className="flex-1" />
      <span className="text-[10px] text-muted-foreground">Tick: {tick}</span>
    </div>
  );
}
