"use client";

import type React from "react";

import { useState, useEffect, useRef } from "react";
import { useUIStore } from "@/src/store/ui-store";
import { useSimulationStore } from "@/src/store/simulation-store";
import type { ComponentInfo } from "@/src/lib/types";

export const COMPONENT_INFO: Record<string, Omit<ComponentInfo, "state">> = {
  CPU: {
    id: "CPU",
    name: "CPU / Memory Controller Interface",
    functionality:
      "Generates memory access requests (read/write), provides address and data buses, and receives acknowledgments from the memory controller.",
  },
  CONTROLLER: {
    id: "CONTROLLER",
    name: "SDRAM Memory Controller",
    functionality:
      "Manages FSM states, generates control signals (RAS, CAS, WE, CS), handles timing delays, and coordinates data transfers between CPU and SDRAM.",
  },
  MEMORY: {
    id: "MEMORY",
    name: "SDRAM Memory Array",
    functionality:
      "Contains memory cell matrix organized in banks/rows/columns. Stores data in capacitors accessed via row and column decoders.",
  },
  ROW_DECODER: {
    id: "ROW_DECODER",
    name: "Row Decoder (12→4096)",
    functionality:
      "Decodes 12-bit row address to select one of 4096 word lines, activating an entire row of memory cells.",
  },
  COLUMN_DECODER: {
    id: "COLUMN_DECODER",
    name: "Column Decoder (10→1024)",
    functionality:
      "Decodes 10-bit column address to select specific columns from the sense amplifier output for read/write operations.",
  },
  SENSE_AMPS: {
    id: "SENSE_AMPS",
    name: "Sense Amplifiers (Row Buffer)",
    functionality:
      "Detects and amplifies small voltage differences on bit lines. Acts as row buffer, caching the entire activated row for faster column access.",
  },
  REFRESH_COUNTER: {
    id: "REFRESH_COUNTER",
    name: "Refresh Counter",
    functionality:
      "Tracks refresh timing and row addresses. Ensures all rows are periodically refreshed to prevent data loss from capacitor discharge.",
  },
  FSM: {
    id: "FSM",
    name: "Finite State Machine",
    functionality:
      "Core control logic transitioning between IDLE, PRECHARGE, ACTIVE, READ, WRITE, and REFRESH states based on commands and timing.",
  },
  DATA_INPUT_REG: {
    id: "DATA_INPUT_REG",
    name: "Data Input Register",
    functionality:
      "Latches write data from CPU data bus, holding it stable during the write operation to memory cells.",
  },
  DATA_OUTPUT_REG: {
    id: "DATA_OUTPUT_REG",
    name: "Data Output Register",
    functionality: "Latches read data from sense amplifiers, driving it onto the CPU data bus during read operations.",
  },
  ADDRESS_REG: {
    id: "ADDRESS_REG",
    name: "Address Register",
    functionality:
      "Captures and holds the full address from CPU, separating it into bank, row, and column components for the decoders.",
  },
};

interface ComponentTooltipProps {
  readonly componentId: string;
  readonly x: number;
  readonly y: number;
  readonly onClose: () => void;
}

export function ComponentTooltip({ componentId, x, y, onClose }: ComponentTooltipProps) {
  const { fsmState, banks, currentAddress } = useSimulationStore();
  const info = COMPONENT_INFO[componentId];

  if (!info) {
    return null;
  }

  const getComponentState = () => {
    switch (componentId) {
      case "FSM":
        return fsmState;
      case "SENSE_AMPS": {
        const activeBank = currentAddress?.bank ?? 0;
        const row = banks[activeBank]?.activeRow;
        return row !== null ? `Row ${row.toString()} Latched` : "Empty";
      }
      case "CPU":
        return currentAddress ? "Active" : "Idle";
      default:
        return fsmState === "IDLE" ? "Idle" : "Active";
    }
  };

  return (
    <div
      className="fixed z-50 bg-popover border border-border rounded-lg shadow-lg p-3 max-w-xs animate-in fade-in-0 zoom-in-95"
      style={{
        left: Math.min(x + 10, window.innerWidth - 320),
        top: Math.min(y + 10, window.innerHeight - 150),
      }}
      onClick={e => {
        e.stopPropagation();
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-foreground">{info.name}</span>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xs">
          ✕
        </button>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[10px] text-muted-foreground">State:</span>
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-primary/20 text-primary">
          {getComponentState()}
        </span>
      </div>
      <p className="text-[11px] text-muted-foreground leading-relaxed">{info.functionality}</p>
    </div>
  );
}

export function useComponentTooltip() {
  const { isCtrlPressed } = useUIStore();
  const [tooltip, setTooltip] = useState<{ componentId: string; x: number; y: number } | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = (componentId: string, e: React.MouseEvent) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);

    hoverTimeoutRef.current = setTimeout(() => {
      setTooltip({ componentId, x: e.clientX, y: e.clientY });
    }, 3000); // 3 second hover
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  const handleClick = (componentId: string, e: React.MouseEvent) => {
    if (isCtrlPressed) {
      e.preventDefault();
      e.stopPropagation();
      setTooltip({ componentId, x: e.clientX, y: e.clientY });
    }
  };

  const closeTooltip = () => {
    setTooltip(null);
  };

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  return { tooltip, handleMouseEnter, handleMouseLeave, handleClick, closeTooltip, isCtrlPressed };
}
