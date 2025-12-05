"use client";

import { Button } from "@/src/components/ui/button";
import { RefreshCw } from "lucide-react";
import { logger } from "@/src/utils/logger";

interface ManualRefreshTriggerProps {
  readonly onInitiateHiddenRefresh: () => void;
}

export function ManualRefreshTrigger({ onInitiateHiddenRefresh }: Readonly<ManualRefreshTriggerProps>) {
  return (
    <Button
      onClick={() => {
        logger.log("[v0] Triggering hidden refresh manually");
        onInitiateHiddenRefresh();
      }}
      variant="outline"
      size="sm"
      className="w-full h-5 text-[9px] bg-purple-500/10 border-purple-500/30 text-purple-400 hover:bg-purple-500/20"
    >
      <RefreshCw className="w-2.5 h-2.5 mr-1" />
      Trigger Hidden Refresh
    </Button>
  );
}
