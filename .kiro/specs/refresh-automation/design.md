# Design Document: Refresh Automation

## Overview

This design document outlines the technical approach for implementing fully automated SDRAM refresh with configurable methods (burst vs. distributed) and timing parameters. The design removes manual refresh controls from the left panel, adds a configuration dialog in the header panel, and implements priority-based refresh scheduling that guarantees no read/write operations occur during required refresh times.

### Design Goals

1. **Full Automation**: Refresh operates automatically without user intervention during simulation
2. **Configurable Methods**: Support both burst and distributed refresh strategies
3. **Priority Guarantee**: Refresh always takes precedence over read/write operations
4. **Clean UI**: Remove manual controls, add pre-simulation configuration dialog
5. **Realistic Behavior**: Match real SDRAM refresh behavior and timing
6. **Bank Awareness**: Properly handle multi-bank precharge requirements

### Key Metrics

- **Refresh Methods**: 2 (Burst, Distributed)
- **Default Retention Time**: 64ms (standard DRAM)
- **Default tRFC**: 60ns per row
- **Total Rows**: 16 (per bank, 4 banks)
- **Configuration Access**: Only when tick === 0

## Architecture

### Refresh System Components

```
┌─────────────────────────────────────────────────────────────┐
│                     Header Panel                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  [Refresh Config Button] (disabled when tick > 0)    │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│              Refresh Configuration Dialog                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Method: ○ Burst  ● Distributed                      │   │
│  │                                                       │   │
│  │  [Burst] Refresh Period: [____] ms                   │   │
│  │  [Dist]  Refresh Interval: [4] ms                    │   │
│  │                                                       │   │
│  │  Retention Time: 64 ms                               │   │
│  │  tRFC: 60 ns                                         │   │
│  │                                                       │   │
│  │  [Cancel]  [Save]                                    │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│              Refresh Scheduler (Store)                       │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  • Tracks next refresh tick                          │   │
│  │  • Monitors current refresh state                    │   │
│  │  • Blocks operations when refresh due                │   │
│  │  • Manages refresh row counter                       │   │
│  │  • Handles bank precharge requirements               │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   FSM State Machine                          │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  IDLE → CHECK_REFRESH → PRECHARGE_ALL → REFRESH     │   │
│  │    ↑                                         │        │   │
│  │    └─────────────────────────────────────────┘        │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### 1. Refresh Configuration Types

**Location**: `src/lib/types.ts`

```typescript
// Refresh method type
export type RefreshMethod = "BURST" | "DISTRIBUTED";

// Refresh configuration
export interface RefreshConfig {
  method: RefreshMethod;
  
  // For BURST: time before burst refresh (ms)
  burstPeriod: number;
  
  // For DISTRIBUTED: time between individual row refreshes (ms)
  distributedInterval: number;
  
  // Standard DRAM parameters
  retentionTime: number;  // 64ms typical
  tRFC: number;           // 60ns typical (in simulation ticks)
}

// Refresh state tracking
export interface RefreshState {
  isActive: boolean;
  method: RefreshMethod;
  currentRow: number;           // For distributed: which row is being refreshed
  rowsRefreshed: number;        // For burst: progress counter
  totalRows: number;            // Total rows to refresh (16 per bank)
  nextRefreshTick: number;      // When next refresh should occur
  isBlocking: boolean;          // Whether refresh is blocking operations
  lastRefreshTick: number;      // When last refresh occurred
}

// Update SimulationState
export interface SimulationState {
  // ... existing fields ...
  
  refreshConfig: RefreshConfig;
  refreshState: RefreshState;
  
  // Remove old refresh fields:
  // refreshMode: RefreshMode;  // REMOVED
  // hiddenRefresh: HiddenRefreshState;  // REMOVED
  // totalRowsToRefresh: number;  // REMOVED
}
```

### 2. Refresh Configuration Dialog Component

**Location**: `src/components/panels/header-panel/refresh-config-dialog.tsx`

```typescript
"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/src/components/ui/dialog";
import { Button } from "@/src/components/ui/button";
import { Label } from "@/src/components/ui/label";
import { Input } from "@/src/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/src/components/ui/radio-group";
import type { RefreshConfig, RefreshMethod } from "@/src/lib/types";

interface RefreshConfigDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly currentConfig: RefreshConfig;
  readonly onSave: (config: RefreshConfig) => void;
}

export function RefreshConfigDialog({
  open,
  onOpenChange,
  currentConfig,
  onSave,
}: Readonly<RefreshConfigDialogProps>) {
  const [method, setMethod] = useState<RefreshMethod>(currentConfig.method);
  const [burstPeriod, setBurstPeriod] = useState(currentConfig.burstPeriod);
  const [distributedInterval, setDistributedInterval] = useState(currentConfig.distributedInterval);
  
  // Validation
  const totalRows = 16; // 16 rows per bank
  const minBurstPeriod = totalRows * currentConfig.tRFC / 1_000_000; // Convert ns to ms
  const maxDistributedInterval = currentConfig.retentionTime / totalRows;
  const minDistributedInterval = currentConfig.tRFC / 1_000_000;
  
  const isBurstValid = method === "BURST" ? burstPeriod >= minBurstPeriod : true;
  const isDistributedValid = method === "DISTRIBUTED" 
    ? (distributedInterval >= minDistributedInterval && distributedInterval <= maxDistributedInterval)
    : true;
  
  const isValid = isBurstValid && isDistributedValid;
  
  const handleSave = () => {
    if (!isValid) return;
    
    onSave({
      ...currentConfig,
      method,
      burstPeriod,
      distributedInterval,
    });
    
    onOpenChange(false);
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Refresh Configuration</DialogTitle>
          <DialogDescription>
            Configure automatic refresh method and timing. Changes apply when simulation starts.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          {/* Method Selection */}
          <div className="space-y-2">
            <Label>Refresh Method</Label>
            <RadioGroup value={method} onValueChange={(v) => setMethod(v as RefreshMethod)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="BURST" id="burst" />
                <Label htmlFor="burst" className="font-normal">
                  Burst - Refresh all rows consecutively
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="DISTRIBUTED" id="distributed" />
                <Label htmlFor="distributed" className="font-normal">
                  Distributed - Refresh rows at evenly-spaced intervals
                </Label>
              </div>
            </RadioGroup>
          </div>
          
          {/* Burst Period */}
          {method === "BURST" && (
            <div className="space-y-2">
              <Label htmlFor="burstPeriod">Burst Refresh Period (ms)</Label>
              <Input
                id="burstPeriod"
                type="number"
                value={burstPeriod}
                onChange={(e) => setBurstPeriod(Number(e.target.value))}
                min={minBurstPeriod}
              />
              {!isBurstValid && (
                <p className="text-xs text-destructive">
                  Period must be at least {minBurstPeriod.toFixed(2)} ms
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Time before all {totalRows} rows are refreshed consecutively
              </p>
            </div>
          )}
          
          {/* Distributed Interval */}
          {method === "DISTRIBUTED" && (
            <div className="space-y-2">
              <Label htmlFor="distributedInterval">Refresh Interval (ms)</Label>
              <Input
                id="distributedInterval"
                type="number"
                value={distributedInterval}
                onChange={(e) => setDistributedInterval(Number(e.target.value))}
                min={minDistributedInterval}
                max={maxDistributedInterval}
                step={0.1}
              />
              {!isDistributedValid && (
                <p className="text-xs text-destructive">
                  Interval must be between {minDistributedInterval.toFixed(2)} ms and {maxDistributedInterval.toFixed(2)} ms
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Time between individual row refreshes
              </p>
            </div>
          )}
          
          {/* Read-only parameters */}
          <div className="space-y-2 pt-2 border-t">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Retention Time:</span>
              <span className="font-mono">{currentConfig.retentionTime} ms</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">tRFC (Refresh Cycle Time):</span>
              <span className="font-mono">{currentConfig.tRFC} ns</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Total Rows:</span>
              <span className="font-mono">{totalRows}</span>
            </div>
          </div>
          
          {/* Slack calculation for distributed refresh */}
          {method === "DISTRIBUTED" && (
            <div className="space-y-2 pt-2 border-t bg-muted/50 p-2 rounded">
              <p className="text-xs font-semibold text-foreground">Timing Analysis:</p>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Available time for operations:</span>
                <span className="font-mono text-green-600">
                  {(distributedInterval * 1_000_000 - currentConfig.tRFC).toFixed(0)} ns 
                  ({((1 - currentConfig.tRFC / (distributedInterval * 1_000_000)) * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Refresh overhead:</span>
                <span className="font-mono">
                  {((currentConfig.tRFC / (distributedInterval * 1_000_000)) * 100).toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Max burst reads per interval:</span>
                <span className="font-mono">
                  ≈{Math.floor((distributedInterval * 1_000_000 - currentConfig.tRFC) / 50)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground italic pt-1">
                Note: Delaying refresh by one operation (≈50ns) is only 0.3% of a 15.6µs interval
              </p>
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!isValid}>
            Save Configuration
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

### 3. Refresh Config Button in Header

**Location**: `src/components/panels/header-panel/refresh-config-button.tsx`

```typescript
"use client";

import { useState } from "react";
import { Settings } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/src/components/ui/tooltip";
import { useSimulationStore } from "@/src/store/simulation-store";
import { RefreshConfigDialog } from "./refresh-config-dialog";

export function RefreshConfigButton() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const tick = useSimulationStore((state) => state.tick);
  const refreshConfig = useSimulationStore((state) => state.refreshConfig);
  const setRefreshConfig = useSimulationStore((state) => state.setRefreshConfig);
  
  const isDisabled = tick > 0;
  
  return (
    <>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDialogOpen(true)}
              disabled={isDisabled}
              className="h-7 text-xs"
            >
              <Settings className="w-3 h-3 mr-1" />
              Refresh Config
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {isDisabled 
              ? "Reset simulation to change refresh configuration" 
              : "Configure automatic refresh settings"}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      
      <RefreshConfigDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        currentConfig={refreshConfig}
        onSave={setRefreshConfig}
      />
    </>
  );
}
```

### 4. Operation Duration Calculator

**Location**: `src/store/simulation-store/operation-duration-calculator.ts`

```typescript
import type { SimulationState, DecomposedAddress } from "@/src/lib/types";

export interface OperationDurationCalculator {
  calculateReadDuration: (state: SimulationState, address: DecomposedAddress) => number;
  calculateWriteDuration: (state: SimulationState, address: DecomposedAddress) => number;
}

export const createOperationDurationCalculator = (): OperationDurationCalculator => ({
  
  calculateReadDuration: (state: SimulationState, address: DecomposedAddress): number => {
    const { timingConfig, banks } = state;
    const targetBank = banks[address.bank];
    
    let duration = 0;
    
    // If bank has wrong row active, need to precharge
    if (targetBank.activeRow !== null && targetBank.activeRow !== address.row) {
      duration += timingConfig.tRP; // Precharge time
    }
    
    // If bank is idle or wrong row, need to activate
    if (targetBank.activeRow !== address.row) {
      duration += timingConfig.tRCD; // Row-to-Column delay
    }
    
    // Read operation itself
    duration += timingConfig.CL; // CAS latency
    
    // Add safety margin for state transitions
    duration += 2;
    
    return duration;
  },
  
  calculateWriteDuration: (state: SimulationState, address: DecomposedAddress): number => {
    const { timingConfig, banks } = state;
    const targetBank = banks[address.bank];
    
    let duration = 0;
    
    // If bank has wrong row active, need to precharge
    if (targetBank.activeRow !== null && targetBank.activeRow !== address.row) {
      duration += timingConfig.tRP; // Precharge time
    }
    
    // If bank is idle or wrong row, need to activate
    if (targetBank.activeRow !== address.row) {
      duration += timingConfig.tRCD; // Row-to-Column delay
    }
    
    // Write operation itself
    duration += timingConfig.tWR; // Write recovery time
    
    // Add safety margin for state transitions
    duration += 2;
    
    return duration;
  },
});
```

### 5. Refresh Conflict Predictor

**Location**: `src/store/simulation-store/refresh-conflict-predictor.ts`

```typescript
import type { SimulationState, DecomposedAddress } from "@/src/lib/types";
import { createOperationDurationCalculator } from "./operation-duration-calculator";

export interface RefreshConflictPredictor {
  willConflictWithRefresh: (
    state: SimulationState, 
    operationType: "READ" | "WRITE",
    address: DecomposedAddress
  ) => boolean;
}

export const createRefreshConflictPredictor = (): RefreshConflictPredictor => {
  const durationCalculator = createOperationDurationCalculator();
  
  return {
    willConflictWithRefresh: (
      state: SimulationState,
      operationType: "READ" | "WRITE",
      address: DecomposedAddress
    ): boolean => {
      const { tick, refreshState } = state;
      const { nextRefreshTick } = refreshState;
      
      // If refresh is already active, definitely conflicts
      if (refreshState.isActive) {
        return true;
      }
      
      // Calculate how long this operation will take
      const operationDuration = operationType === "READ"
        ? durationCalculator.calculateReadDuration(state, address)
        : durationCalculator.calculateWriteDuration(state, address);
      
      // Predict when operation will complete
      const operationCompletionTick = tick + operationDuration;
      
      // Add safety buffer (3 ticks)
      const SAFETY_BUFFER = 3;
      
      // Check if operation would complete after refresh is due
      const wouldConflict = operationCompletionTick >= (nextRefreshTick - SAFETY_BUFFER);
      
      if (wouldConflict) {
        console.warn(
          `[REFRESH PRIORITY] Blocking ${operationType} operation. ` +
          `Would complete at tick ${operationCompletionTick}, ` +
          `but refresh due at tick ${nextRefreshTick}`
        );
      }
      
      return wouldConflict;
    },
  };
};
```

### 6. Refresh Scheduler Logic

**Location**: `src/store/simulation-store/refresh-scheduler.ts`

```typescript
import type { SimulationState, RefreshMethod } from "@/src/lib/types";

export interface RefreshScheduler {
  shouldRefresh: (state: SimulationState) => boolean;
  calculateNextRefreshTick: (state: SimulationState) => number;
  initiateRefresh: (state: SimulationState) => Partial<SimulationState>;
  processRefreshCycle: (state: SimulationState) => Partial<SimulationState>;
  completeRefresh: (state: SimulationState) => Partial<SimulationState>;
}

export const createRefreshScheduler = (): RefreshScheduler => ({
  
  shouldRefresh: (state: SimulationState): boolean => {
    // Don't refresh if already refreshing
    if (state.refreshState.isActive) return false;
    
    // Don't refresh if simulation not started
    if (state.tick === 0) return false;
    
    // Check if refresh is due
    return state.tick >= state.refreshState.nextRefreshTick;
  },
  
  calculateNextRefreshTick: (state: SimulationState): number => {
    const { method, burstPeriod, distributedInterval } = state.refreshConfig;
    const { tick } = state;
    
    if (method === "BURST") {
      // Convert ms to ticks (assuming 1 tick = 1ns for simplicity)
      const periodInTicks = burstPeriod * 1_000_000;
      return tick + periodInTicks;
    } else {
      // DISTRIBUTED
      const intervalInTicks = distributedInterval * 1_000_000;
      return tick + intervalInTicks;
    }
  },
  
  initiateRefresh: (state: SimulationState): Partial<SimulationState> => {
    const { method } = state.refreshConfig;
    const totalRows = 16; // 16 rows per bank
    
    // Check if all banks are idle, if not, precharge them
    const anyBankActive = state.banks.some(bank => bank.activeRow !== null);
    
    if (anyBankActive) {
      // Need to precharge all banks first
      return {
        fsmState: "PRECHARGE",
        controlSignals: { RAS_N: 0, CAS_N: 1, WE_N: 0, CS_N: 0 },
        currentWaitTicks: state.timingConfig.tRP,
        cpuState: "STALLED",
        refreshState: {
          ...state.refreshState,
          isBlocking: true,
        },
      };
    }
    
    // All banks idle, can start refresh
    if (method === "BURST") {
      return {
        fsmState: "REFRESH",
        cpuState: "STALLED",
        isRefreshing: true,
        controlSignals: { RAS_N: 0, CAS_N: 0, WE_N: 1, CS_N: 0 },
        currentWaitTicks: state.timingConfig.tRFC,
        refreshState: {
          ...state.refreshState,
          isActive: true,
          method: "BURST",
          currentRow: 0,
          rowsRefreshed: 0,
          totalRows,
          isBlocking: true,
        },
        activeComponents: ["REFRESH_COUNTER", "ROW_DECODER", "MEMORY_ARRAY", "SENSE_AMPS"],
      };
    } else {
      // DISTRIBUTED - refresh one row
      return {
        fsmState: "REFRESH",
        cpuState: "STALLED",
        isRefreshing: true,
        controlSignals: { RAS_N: 0, CAS_N: 0, WE_N: 1, CS_N: 0 },
        currentWaitTicks: state.timingConfig.tRFC,
        refreshState: {
          ...state.refreshState,
          isActive: true,
          method: "DISTRIBUTED",
          currentRow: state.refreshState.currentRow,
          rowsRefreshed: 1,
          totalRows: 1, // Only one row for distributed
          isBlocking: true,
        },
        activeComponents: ["REFRESH_COUNTER", "ROW_DECODER", "MEMORY_ARRAY", "SENSE_AMPS"],
      };
    }
  },
  
  processRefreshCycle: (state: SimulationState): Partial<SimulationState> => {
    if (state.currentWaitTicks > 0) {
      return {}; // Still waiting
    }
    
    const { method } = state.refreshState;
    const { currentRow, rowsRefreshed, totalRows } = state.refreshState;
    
    // Refresh the current row across all banks
    const newMatrix = [...state.memoryMatrix];
    for (let bank = 0; bank < 4; bank++) {
      newMatrix[bank] = [...newMatrix[bank]];
      newMatrix[bank][currentRow] = newMatrix[bank][currentRow].map(
        cell => ({ ...cell, charged: true })
      );
    }
    
    if (method === "BURST") {
      // Check if more rows to refresh
      if (rowsRefreshed < totalRows) {
        const nextRow = (currentRow + 1) % 16;
        return {
          memoryMatrix: newMatrix,
          currentWaitTicks: state.timingConfig.tRFC,
          refreshState: {
            ...state.refreshState,
            currentRow: nextRow,
            rowsRefreshed: rowsRefreshed + 1,
          },
        };
      } else {
        // Burst complete
        return createRefreshScheduler().completeRefresh(state);
      }
    } else {
      // DISTRIBUTED - single row done
      return createRefreshScheduler().completeRefresh(state);
    }
  },
  
  completeRefresh: (state: SimulationState): Partial<SimulationState> => {
    const nextRow = (state.refreshState.currentRow + 1) % 16;
    const nextRefreshTick = createRefreshScheduler().calculateNextRefreshTick(state);
    
    return {
      fsmState: "IDLE",
      cpuState: "IDLE",
      isRefreshing: false,
      controlSignals: { RAS_N: 1, CAS_N: 1, WE_N: 1, CS_N: 1 },
      refreshState: {
        ...state.refreshState,
        isActive: false,
        currentRow: nextRow,
        rowsRefreshed: 0,
        nextRefreshTick,
        isBlocking: false,
        lastRefreshTick: state.tick,
      },
      refreshCounter: state.refreshCounter + 1,
      activeComponents: [],
    };
  },
});
```

### 7. Burst Read Implementation with Row Boundary Validation

**Location**: `src/store/simulation-store/burst-read-validator.ts`

```typescript
export interface BurstReadValidator {
  validateBurstLength: (startColumn: number, requestedLength: number) => {
    isValid: boolean;
    maxAllowedLength: number;
    message: string;
  };
}

export const createBurstReadValidator = (): BurstReadValidator => ({
  validateBurstLength: (startColumn: number, requestedLength: number) => {
    // Calculate how many columns remain in the row (16 columns total, 0-15)
    const columnsRemaining = 16 - startColumn;
    
    // Burst cannot cross row boundary
    const maxAllowedLength = Math.min(columnsRemaining, 8); // Max 8 reads
    
    if (startColumn === 15) {
      return {
        isValid: false,
        maxAllowedLength: 0,
        message: "BURST INVALID: At row boundary (column 15)",
      };
    }
    
    if (requestedLength > maxAllowedLength) {
      return {
        isValid: false,
        maxAllowedLength,
        message: `BURST REDUCED: Row boundary (max ${maxAllowedLength} reads from column ${startColumn})`,
      };
    }
    
    return {
      isValid: true,
      maxAllowedLength,
      message: "",
    };
  },
});
```

**Location**: `src/store/simulation-store/actions.ts`

Add burst read action:

```typescript
initiateBurstRead: (address: DecomposedAddress) => {
  const state = get();
  
  // STEP 1: Validate row boundary constraints
  const burstValidator = createBurstReadValidator();
  const validation = burstValidator.validateBurstLength(
    address.column,
    state.burstLength
  );
  
  if (!validation.isValid) {
    // Block or reduce burst due to row boundary
    const adjustedLength = validation.maxAllowedLength;
    
    if (adjustedLength === 0) {
      // Cannot burst at all
      set({ cpuState: "IDLE" });
      get().addError({
        type: "INVALID_STATE",
        message: validation.message,
        component: "CPU",
      });
      return;
    }
    
    // Reduce burst length to fit within row
    console.warn(validation.message);
    set({ burstLength: adjustedLength });
  }
  
  // STEP 2: Check refresh conflict
  const conflictPredictor = createRefreshConflictPredictor();
  const durationCalculator = createOperationDurationCalculator();
  
  const effectiveBurstLength = validation.isValid 
    ? state.burstLength 
    : validation.maxAllowedLength;
  
  const baseDuration = durationCalculator.calculateReadDuration(state, address);
  const burstDuration = baseDuration + (effectiveBurstLength - 1);
  
  // CRITICAL: Check if burst would conflict with upcoming refresh
  const wouldConflict = (state.tick + burstDuration) >= (state.refreshState.nextRefreshTick - 3);
  
  if (wouldConflict) {
    // Block the entire burst operation
    set({ 
      cpuState: "STALLED",
      pendingRequest: { type: "BURST_READ", address, burstLength: effectiveBurstLength },
    });
    
    get().addError({ 
      type: "REFRESH_COLLISION", 
      message: `Burst read blocked: Would take ${burstDuration} ticks, refresh due in ${state.refreshState.nextRefreshTick - state.tick} ticks`, 
      component: "CPU" 
    });
    
    return; // Don't start the burst
  }
  
  // STEP 3: Safe to proceed with burst read
  set({
    pendingRequest: { type: "BURST_READ", address, burstLength: effectiveBurstLength },
    currentAddress: address,
    addressRegister: address.fullAddress,
    columnAddressCounter: address.column,
    cpuState: "BUSY",
    burstCounter: 0,
    currentLifecycleStep: "REQ_GEN",
    completedLifecycleSteps: [],
    activeComponents: ["CPU", "ADDRESS_REG"],
    activeWires: ["ADDRESS_BUS"],
  });
},
```

Update operation duration calculator:

```typescript
calculateBurstReadDuration: (state: SimulationState, address: DecomposedAddress, burstLength: number): number => {
  const { timingConfig, banks } = state;
  const targetBank = banks[address.bank];
  
  let duration = 0;
  
  // If bank has wrong row active, need to precharge
  if (targetBank.activeRow !== null && targetBank.activeRow !== address.row) {
    duration += timingConfig.tRP; // Precharge time
  }
  
  // If bank is idle or wrong row, need to activate
  if (targetBank.activeRow !== address.row) {
    duration += timingConfig.tRCD; // Row-to-Column delay
  }
  
  // First read takes CL cycles
  duration += timingConfig.CL;
  
  // Subsequent reads take 1 cycle each (pipelined)
  duration += (burstLength - 1);
  
  // Add safety margin
  duration += 2;
  
  return duration;
},
```

### 8. Integration with Operation Initiation

**Location**: `src/store/simulation-store/actions.ts`

Update `initiateRead` and `initiateWrite` to check for conflicts:

```typescript
initiateRead: (address: DecomposedAddress) => {
  const state = get();
  const conflictPredictor = createRefreshConflictPredictor();
  
  // CRITICAL: Check if operation would conflict with upcoming refresh
  if (conflictPredictor.willConflictWithRefresh(state, "READ", address)) {
    // Block the operation - set CPU to STALLED
    set({ 
      cpuState: "STALLED",
      // Store the blocked request for later
      pendingRequest: { type: "READ", address, burstLength: state.burstLength },
    });
    
    get().addError({ 
      type: "REFRESH_COLLISION", 
      message: "Read blocked: Refresh priority", 
      component: "CPU" 
    });
    
    return; // Don't start the operation
  }
  
  // Safe to proceed with read
  set({
    pendingRequest: { type: "READ", address, burstLength: state.burstLength },
    currentAddress: address,
    addressRegister: address.fullAddress,
    columnAddressCounter: address.column,
    cpuState: "BUSY",
    currentLifecycleStep: "REQ_GEN",
    completedLifecycleSteps: [],
    activeComponents: ["CPU", "ADDRESS_REG"],
    activeWires: ["ADDRESS_BUS"],
  });
},

initiateWrite: (address: DecomposedAddress, data: number) => {
  const state = get();
  const conflictPredictor = createRefreshConflictPredictor();
  
  // CRITICAL: Check if operation would conflict with upcoming refresh
  if (conflictPredictor.willConflictWithRefresh(state, "WRITE", address)) {
    // Block the operation - set CPU to STALLED
    set({ 
      cpuState: "STALLED",
      // Store the blocked request for later
      pendingRequest: { type: "WRITE", address, data, burstLength: state.burstLength },
    });
    
    get().addError({ 
      type: "REFRESH_COLLISION", 
      message: "Write blocked: Refresh priority", 
      component: "CPU" 
    });
    
    return; // Don't start the operation
  }
  
  // Safe to proceed with write
  set({
    pendingRequest: { type: "WRITE", address, data, burstLength: state.burstLength },
    currentAddress: address,
    addressRegister: address.fullAddress,
    columnAddressCounter: address.column,
    dataInputRegister: data,
    cpuState: "BUSY",
    currentLifecycleStep: "REQ_GEN",
    completedLifecycleSteps: [],
    activeComponents: ["CPU", "ADDRESS_REG", "DATA_INPUT_REG"],
    activeWires: ["ADDRESS_BUS", "DATA_BUS"],
  });
},
```

### 8. Integration with FSM

**Location**: `src/store/simulation-store/actions.ts`

Update `advanceTick` to check for refresh:

```typescript
advanceTick: () => {
  const state = get();
  const scheduler = createRefreshScheduler();
  
  // CRITICAL: Check if refresh is due BEFORE processing operations
  if (scheduler.shouldRefresh(state)) {
    const refreshUpdates = scheduler.initiateRefresh(state);
    set(refreshUpdates);
    
    // Log critical error if we somehow missed the deadline
    if (state.tick > state.refreshState.nextRefreshTick) {
      console.error(
        `[CRITICAL] Refresh deadline missed! ` +
        `Current tick: ${state.tick}, ` +
        `Refresh was due at: ${state.refreshState.nextRefreshTick}`
      );
    }
    
    return; // Don't process other operations this tick
  }
  
  // Normal tick processing
  const newTick = state.tick + 1;
  // ... rest of existing advanceTick logic
  
  get().transitionFSM();
},
```

Update `transitionFSM` to handle refresh state:

```typescript
transitionFSM: () => {
  const state = get();
  const { fsmState } = state;
  
  // Handle refresh state
  if (fsmState === "REFRESH" && state.refreshState.isActive) {
    const scheduler = createRefreshScheduler();
    const updates = scheduler.processRefreshCycle(state);
    set(updates);
    return;
  }
  
  // ... rest of existing FSM logic
},
```

### 6. Remove Old Refresh Components

**Files to Modify**:

1. **src/components/panels/left-panel/index.tsx**
   - Remove `RefreshControlSection` import and usage
   - Remove refresh-related props

2. **src/components/panels/left-panel/refresh-control-section.tsx**
   - DELETE FILE

3. **src/components/panels/left-panel/refresh-control/** (entire directory)
   - DELETE DIRECTORY

4. **src/components/panels/left-panel/operations-section.tsx**
   - Remove `onBurstRead` prop
   - Remove Burst button

5. **src/components/panels/left-panel/hooks/use-memory-handlers.ts**
   - Remove `handleBurstRead` function
   - Remove from return object

6. **src/components/panels/left-panel/types.ts**
   - Remove `handleBurstRead` from interface

7. **src/components/panels/left-panel/constants.ts**
   - Remove `BURST_READ_COUNT`
   - Remove `BURST_READ_DELAY_MS`

### 10. Dynamic Burst Length Configuration Component

**Location**: `src/components/panels/header-panel/burst-length-config.tsx`

```typescript
"use client";

import { useEffect, useMemo } from "react";
import { useSimulationStore } from "@/src/store/simulation-store";
import { Label } from "@/src/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/src/components/ui/tooltip";

export function BurstLengthConfig() {
  const burstLength = useSimulationStore((state) => state.burstLength);
  const setBurstLength = useSimulationStore((state) => state.setBurstLength);
  const currentAddress = useSimulationStore((state) => state.currentAddress);
  
  // Calculate maximum burst length based on current column
  const maxBurstLength = useMemo(() => {
    if (!currentAddress) return 8;
    
    const column = currentAddress.column;
    const columnsRemaining = 16 - column;
    
    // Max burst is limited by columns remaining or 8, whichever is smaller
    return Math.min(columnsRemaining, 8);
  }, [currentAddress]);
  
  // Auto-reduce burst length if it exceeds maximum
  useEffect(() => {
    if (burstLength > maxBurstLength) {
      setBurstLength(maxBurstLength);
    }
  }, [burstLength, maxBurstLength, setBurstLength]);
  
  // Determine if burst is disabled (at row boundary)
  const isDisabled = maxBurstLength === 0 || (currentAddress?.column === 15);
  
  // Generate available options based on max burst length
  const availableOptions = useMemo(() => {
    const options = [];
    if (maxBurstLength >= 2) options.push(2);
    if (maxBurstLength >= 4) options.push(4);
    if (maxBurstLength >= 8) options.push(8);
    return options;
  }, [maxBurstLength]);
  
  return (
    <div className="flex items-center gap-2">
      <Label className="text-xs text-muted-foreground whitespace-nowrap">
        Burst Length:
      </Label>
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div>
              <Select
                value={isDisabled ? "N/A" : String(burstLength)}
                onValueChange={(value) => setBurstLength(Number(value))}
                disabled={isDisabled}
              >
                <SelectTrigger className="h-7 w-16 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availableOptions.map(option => (
                    <SelectItem key={option} value={String(option)}>
                      {option}
                    </SelectItem>
                  ))}
                  {isDisabled && <SelectItem value="N/A">N/A</SelectItem>}
                </SelectContent>
              </Select>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            {isDisabled 
              ? "Cannot burst from column 15 (row boundary)"
              : maxBurstLength < 8
                ? `Max ${maxBurstLength} reads from column ${currentAddress?.column} (row boundary)`
                : `Burst up to ${maxBurstLength} reads`}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
}
```

### 11. Update Header Panel

**Location**: `src/components/panels/header-panel/index.tsx`

```typescript
import { RefreshConfigButton } from "./refresh-config-button";
import { BurstLengthConfig } from "./burst-length-config";

export function HeaderPanel() {
  return (
    <header className="h-[60px] bg-card border-b border-border px-4 flex items-center justify-between gap-4">
      {/* Left: Logo & Playback */}
      <div className="flex items-center gap-4">
        <LogoSection />
        <div className="h-6 w-px bg-border" />
        <PlaybackControls />
      </div>

      {/* Center: Clock & Timing Config */}
      <div className="flex items-center gap-4">
        <ClockConfig />
        <SpeedControl />
        <RefreshConfigButton />  {/* NEW */}
        <BurstLengthConfig />    {/* NEW */}
        <CasLatencyConfig />
        <StatusDisplay />
      </div>

      {/* Right: View Modes & Settings */}
      <div className="flex items-center gap-2">
        <ViewModeSelector />
        <div className="h-6 w-px bg-border" />
        <ToolbarActions />
      </div>
    </header>
  );
}
```

**Note**: Remove the old `<BurstConfig />` component as it's replaced by `<BurstLengthConfig />`

### 8. Update Status Display

**Location**: `src/components/panels/header-panel/status-display.tsx`

Add refresh status information:

```typescript
const refreshState = useSimulationStore((state) => state.refreshState);
const refreshConfig = useSimulationStore((state) => state.refreshConfig);

// In the render:
{refreshState.isActive && (
  <div className="flex items-center gap-1 text-xs">
    <RefreshCw className="w-3 h-3 animate-spin text-purple-400" />
    <span className="text-purple-400">
      {refreshConfig.method === "BURST" 
        ? `Burst: ${refreshState.rowsRefreshed}/${refreshState.totalRows}`
        : `Refresh: Row ${refreshState.currentRow}`}
    </span>
  </div>
)}
```

## CPU Burst Read Registers

### Updated CPU Block Component

**Location**: `src/components/circuit/blocks/cpu-block/cpu-block.tsx`

```typescript
interface CPUBlockProps {
  readonly x: number;
  readonly y: number;
  readonly isActive: boolean;
  readonly cpuState: CPUState;
  readonly currentAddress: number;
  readonly dataValue: number;
  readonly burstReadData: number[];  // NEW: Array of burst read values
  readonly burstLength: number;      // NEW: Current burst length
  readonly burstProgress: number;    // NEW: Current burst progress (0-burstLength)
}

export function CPUBlock({ 
  x, 
  y, 
  isActive, 
  cpuState, 
  currentAddress, 
  dataValue,
  burstReadData,
  burstLength,
  burstProgress,
}: CPUBlockProps) {
  return (
    <g transform={`translate(${String(x)}, ${String(y)})`}>
      {/* Main CPU Block - increased height for burst registers */}
      <rect
        x={0}
        y={0}
        width={CPU_DIMENSIONS.WIDTH}
        height={CPU_DIMENSIONS.HEIGHT + 200}  // Increased for 8 registers
        // ... rest of props
      />

      {/* Title */}
      <text x={90} y={25} textAnchor="middle" className="fill-foreground text-sm font-bold">
        CPU
      </text>

      <StateIndicator cpuState={cpuState} />

      {/* Existing registers */}
      <RegisterDisplay label="PC" value={formatProgramCounter(currentAddress)} yOffset={75} />
      <RegisterDisplay label="MAR" value={formatAddress(currentAddress)} yOffset={125} isActive={isActive} />
      <RegisterDisplay label="MDR" value={formatDataValue(dataValue)} yOffset={175} isActive={isActive} />

      {/* NEW: Burst Read Data Registers */}
      <g transform="translate(0, 225)">
        <text x={10} y={0} className="fill-muted-foreground text-xs font-semibold">
          Burst Data Registers:
        </text>
        
        {/* Show burst progress if active */}
        {burstProgress > 0 && burstProgress < burstLength && (
          <text x={10} y={15} className="fill-blue-400 text-xs">
            Burst: {burstProgress}/{burstLength}
          </text>
        )}
        
        {/* 8 Data Registers (DR0-DR7) */}
        {Array.from({ length: 8 }).map((_, index) => {
          const hasData = index < burstReadData.length;
          const isCurrentlyUpdating = index === burstProgress - 1;
          const value = hasData ? burstReadData[index] : null;
          
          return (
            <BurstRegisterDisplay
              key={index}
              label={`DR${index}`}
              value={value}
              yOffset={30 + index * 20}
              isActive={isCurrentlyUpdating}
              isHighlighted={hasData && burstProgress === burstLength}
            />
          );
        })}
      </g>

      <ControlUnit />
      <OutputPins />
    </g>
  );
}
```

### Burst Register Display Component

**Location**: `src/components/circuit/blocks/cpu-block/burst-register-display.tsx`

```typescript
"use client";

import { cn } from "@/src/lib/utils";

interface BurstRegisterDisplayProps {
  readonly label: string;
  readonly value: number | null;
  readonly yOffset: number;
  readonly isActive?: boolean;
  readonly isHighlighted?: boolean;
}

export function BurstRegisterDisplay({
  label,
  value,
  yOffset,
  isActive = false,
  isHighlighted = false,
}: BurstRegisterDisplayProps) {
  const displayValue = value !== null 
    ? `0x${value.toString(16).padStart(2, '0').toUpperCase()}`
    : "0x--";
  
  return (
    <g transform={`translate(10, ${String(yOffset)})`}>
      {/* Register background */}
      <rect
        x={0}
        y={-12}
        width={160}
        height={18}
        rx={2}
        className={cn(
          "transition-all duration-300",
          isActive && "fill-blue-500/20 stroke-blue-400",
          isHighlighted && "fill-green-500/20 stroke-green-400",
          !isActive && !isHighlighted && "fill-muted/50 stroke-border"
        )}
        strokeWidth={1}
      />
      
      {/* Label */}
      <text
        x={5}
        y={0}
        className={cn(
          "text-xs font-mono transition-colors duration-300",
          isActive ? "fill-blue-400" : isHighlighted ? "fill-green-400" : "fill-muted-foreground"
        )}
      >
        {label}:
      </text>
      
      {/* Value */}
      <text
        x={45}
        y={0}
        className={cn(
          "text-xs font-mono transition-all duration-300",
          value !== null ? "fill-foreground" : "fill-muted-foreground/50",
          isActive && "fill-blue-400 font-bold",
          isHighlighted && "fill-green-400"
        )}
      >
        {displayValue}
      </text>
      
      {/* Animation indicator when updating */}
      {isActive && (
        <circle
          cx={155}
          cy={-3}
          r={3}
          className="fill-blue-400 animate-pulse"
        />
      )}
    </g>
  );
}
```

### Update Simulation State

**Location**: `src/lib/types.ts`

```typescript
export interface SimulationState {
  // ... existing fields ...
  
  // NEW: Burst read data storage
  burstReadData: number[];  // Array storing burst read values
  burstProgress: number;    // Current position in burst (0 to burstLength)
  
  // ... rest of fields ...
}
```

### Update Store Actions

**Location**: `src/store/simulation-store/actions.ts`

```typescript
// When burst read starts
initiateBurstRead: (address: DecomposedAddress) => {
  // ... validation logic ...
  
  set({
    // ... existing fields ...
    burstReadData: [],  // Clear previous burst data
    burstProgress: 0,   // Reset progress
  });
},

// When each burst item completes
processBurstRead: (set, state, data) => {
  set({
    burstReadData: [...state.burstReadData, data],  // Append new data
    burstProgress: state.burstProgress + 1,         // Increment progress
    burstCounter: state.burstCounter + 1,
    columnAddressCounter: state.columnAddressCounter + 1,
    dataOutputRegister: data,
    lastReadData: data,
    currentWaitTicks: 1,
    currentLifecycleStep: "DATA_LATCH",
    activeComponents: ["DATA_OUTPUT_REG", "SENSE_AMPS"],
  });
},
```

## Data Models

### Default Configuration

```typescript
export const DEFAULT_REFRESH_CONFIG: RefreshConfig = {
  method: "DISTRIBUTED",
  burstPeriod: 64, // 64ms
  distributedInterval: 4, // 64ms / 16 rows = 4ms per row
  retentionTime: 64, // 64ms standard
  tRFC: 60, // 60ns in simulation ticks
};

export const INITIAL_REFRESH_STATE: RefreshState = {
  isActive: false,
  method: "DISTRIBUTED",
  currentRow: 0,
  rowsRefreshed: 0,
  totalRows: 16,
  nextRefreshTick: 0,
  isBlocking: false,
  lastRefreshTick: 0,
  delayedRefreshCount: 0,
  totalRefreshDelay: 0,
  maxRefreshDelay: 0,
};
```

### Slack Time Calculator

**Location**: `src/store/simulation-store/slack-calculator.ts`

```typescript
export interface SlackCalculator {
  calculateSlack: (config: RefreshConfig) => {
    slackTime: number;
    slackPercentage: number;
    maxBurstReads: number;
    refreshOverhead: number;
  };
}

export const createSlackCalculator = (): SlackCalculator => ({
  calculateSlack: (config: RefreshConfig) => {
    const { distributedInterval, tRFC } = config;
    
    // Convert ms to ns for calculation
    const intervalNs = distributedInterval * 1_000_000;
    
    // Slack time = time available for operations
    const slackTime = intervalNs - tRFC;
    
    // Slack as percentage of interval
    const slackPercentage = (slackTime / intervalNs) * 100;
    
    // Refresh overhead (time spent refreshing)
    const refreshOverhead = (tRFC / intervalNs) * 100;
    
    // Estimate max burst reads that fit
    // Assume burst read takes ~50ns (typical)
    const avgBurstDuration = 50;
    const maxBurstReads = Math.floor(slackTime / avgBurstDuration);
    
    return {
      slackTime,
      slackPercentage,
      maxBurstReads,
      refreshOverhead,
    };
  },
});
```

### Refresh Delay Logger

**Location**: `src/store/simulation-store/refresh-delay-logger.ts`

```typescript
export interface RefreshDelayLogger {
  logDelay: (delayTicks: number, intervalTicks: number) => void;
  getStatistics: () => {
    delayedCount: number;
    averageDelay: number;
    maxDelay: number;
  };
}

export const createRefreshDelayLogger = (): RefreshDelayLogger => {
  let delayedCount = 0;
  let totalDelay = 0;
  let maxDelay = 0;
  
  return {
    logDelay: (delayTicks: number, intervalTicks: number) => {
      if (delayTicks > 0) {
        delayedCount++;
        totalDelay += delayTicks;
        maxDelay = Math.max(maxDelay, delayTicks);
        
        const delayPercentage = (delayTicks / intervalTicks) * 100;
        
        if (delayPercentage < 1) {
          console.log(
            `[REFRESH DELAY] Negligible: ${delayTicks} ticks (${delayPercentage.toFixed(2)}% of interval)`
          );
        } else if (delayPercentage > 10) {
          console.warn(
            `[REFRESH DELAY] Significant: ${delayTicks} ticks (${delayPercentage.toFixed(2)}% of interval)`
          );
        } else {
          console.log(
            `[REFRESH DELAY] Acceptable: ${delayTicks} ticks (${delayPercentage.toFixed(2)}% of interval)`
          );
        }
      }
    },
    
    getStatistics: () => ({
      delayedCount,
      averageDelay: delayedCount > 0 ? totalDelay / delayedCount : 0,
      maxDelay,
    }),
  };
};
```

## Error Handling

### Validation Errors

1. **Burst Period Too Short**: Period < (totalRows * tRFC)
2. **Distributed Interval Too Long**: Interval > (retentionTime / totalRows)
3. **Distributed Interval Too Short**: Interval < tRFC

### Runtime Errors

1. **Refresh Collision**: If refresh is due but banks can't be precharged
   - Solution: Force PRECHARGE_ALL and wait
2. **Invalid State**: If refresh initiated in wrong FSM state
   - Solution: Log error and skip refresh cycle

## Testing Strategy

### Unit Tests

1. **Refresh Scheduler Tests**
   - Test `shouldRefresh` logic
   - Test `calculateNextRefreshTick` for both methods
   - Test `initiateRefresh` with idle and active banks
   - Test `processRefreshCycle` for burst and distributed
   - Test `completeRefresh` state transitions

2. **Configuration Validation Tests**
   - Test burst period validation
   - Test distributed interval validation
   - Test edge cases (minimum/maximum values)

### Integration Tests

1. **Burst Refresh Flow**
   - Start simulation with burst config
   - Verify all rows refreshed consecutively
   - Verify operations blocked during burst
   - Verify next burst scheduled correctly

2. **Distributed Refresh Flow**
   - Start simulation with distributed config
   - Verify single row refreshed at intervals
   - Verify minimal operation blocking
   - Verify row counter wraps correctly

3. **Priority Tests**
   - Initiate read, trigger refresh mid-operation
   - Verify read completes before refresh
   - Verify refresh blocks next operation

## CPU Burst Read Registers and Data Bus Animation

### CPU Register Array (R0-R7)

**Location**: `src/components/circuit/blocks/cpu-block/cpu-registers.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import { RegisterDisplay } from "./register-display";

interface CPURegistersProps {
  readonly burstData: number[];  // Array of read data (up to 8 values)
  readonly burstLength: number;  // How many registers to show as active
  readonly isUpdating: boolean;  // Whether data is currently being written
}

export function CPURegisters({ burstData, burstLength, isUpdating }: Readonly<CPURegistersProps>) {
  const [highlightedIndex, setHighlightedIndex] = useState<number>(-1);
  
  // Animate register updates sequentially
  useEffect(() => {
    if (isUpdating && burstLength > 0) {
      let currentIndex = 0;
      const interval = setInterval(() => {
        setHighlightedIndex(currentIndex);
        currentIndex++;
        if (currentIndex >= burstLength) {
          clearInterval(interval);
          // Keep all registers highlighted for 1 second
          setTimeout(() => setHighlightedIndex(-1), 1000);
        }
      }, 100); // 100ms between each register update
      
      return () => clearInterval(interval);
    }
  }, [isUpdating, burstLength]);
  
  const registerNames = ["R0", "R1", "R2", "R3", "R4", "R5", "R6", "R7"];
  
  return (
    <g transform="translate(10, 200)">
      <text x={0} y={-10} className="fill-muted-foreground text-[10px]">
        Data Registers
      </text>
      
      {registerNames.map((name, index) => {
        const hasData = index < burstLength && burstData[index] !== undefined;
        const value = hasData 
          ? `0x${burstData[index].toString(16).padStart(2, '0').toUpperCase()}`
          : "0x--";
        const isHighlighted = index === highlightedIndex || (highlightedIndex === -1 && index < burstLength);
        
        return (
          <RegisterDisplay
            key={name}
            label={name}
            value={value}
            yOffset={index * 45}
            isActive={isHighlighted}
            activeColor="#10b981" // Green for data registers
          />
        );
      })}
    </g>
  );
}
```

### Data Bus Animation

**Location**: `src/components/circuit/wires/data-bus-wire.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";

interface DataBusWireProps {
  readonly from: { x: number; y: number };
  readonly to: { x: number; y: number };
  readonly isActive: boolean;
  readonly dataValue?: number;
  readonly direction: "MEMORY_TO_CPU" | "CPU_TO_MEMORY";
}

export function DataBusWire({
  from,
  to,
  isActive,
  dataValue,
  direction,
}: Readonly<DataBusWireProps>) {
  const [animationProgress, setAnimationProgress] = useState(0);
  
  useEffect(() => {
    if (isActive) {
      setAnimationProgress(0);
      const duration = 500; // 500ms animation
      const startTime = Date.now();
      
      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        setAnimationProgress(progress);
        
        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      
      requestAnimationFrame(animate);
    } else {
      setAnimationProgress(0);
    }
  }, [isActive]);
  
  // Calculate data packet position based on direction
  const packetX = direction === "MEMORY_TO_CPU"
    ? from.x + (to.x - from.x) * animationProgress
    : to.x + (from.x - to.x) * animationProgress;
    
  const packetY = direction === "MEMORY_TO_CPU"
    ? from.y + (to.y - from.y) * animationProgress
    : to.y + (from.y - to.y) * animationProgress;
  
  return (
    <g>
      {/* Base wire */}
      <line
        x1={from.x}
        y1={from.y}
        x2={to.x}
        y2={to.y}
        stroke={isActive ? "#3b82f6" : "#6b7280"}
        strokeWidth={isActive ? 3 : 2}
        strokeOpacity={isActive ? 1 : 0.3}
        className="transition-all duration-300"
      />
      
      {/* Animated data packet */}
      {isActive && animationProgress < 1 && (
        <g transform={`translate(${packetX}, ${packetY})`}>
          {/* Packet glow */}
          <circle
            r={8}
            fill="#3b82f6"
            fillOpacity={0.3}
            className="animate-pulse"
          />
          {/* Packet core */}
          <circle
            r={4}
            fill="#3b82f6"
          />
          {/* Data value label */}
          {dataValue !== undefined && (
            <text
              x={10}
              y={5}
              className="fill-foreground text-[8px] font-mono"
            >
              0x{dataValue.toString(16).padStart(2, '0').toUpperCase()}
            </text>
          )}
        </g>
      )}
      
      {/* Direction arrow */}
      {isActive && (
        <g transform={`translate(${to.x}, ${to.y})`}>
          <polygon
            points={direction === "MEMORY_TO_CPU" ? "-6,-4 0,0 -6,4" : "6,-4 0,0 6,4"}
            fill="#3b82f6"
          />
        </g>
      )}
    </g>
  );
}
```

### Integration with Read Operations

**Location**: `src/store/simulation-store/state-handlers.ts`

Update read completion handler to trigger data bus animation:

```typescript
handleReadComplete: (state: SimulationState, data: number) => {
  // Trigger data bus animation
  set({
    activeWires: ["DATA_BUS"],
    dataTransferDirection: "MEMORY_TO_CPU",
    dataTransferValue: data,
  });
  
  // Wait for animation to complete (500ms)
  setTimeout(() => {
    // Update CPU register
    set({
      cpuRegisters: {
        ...state.cpuRegisters,
        R0: data,
      },
      activeWires: [],
    });
    
    // Check if refresh is needed
    const shouldRefresh = state.refreshMode === "HIDDEN" && state.tick >= state.nextRefreshTick;
    
    if (shouldRefresh) {
      transitionToHiddenRefresh(set, state, {
        priorReadDataValid: true,
        priorReadData: data,
        currentLifecycleStep: "BUS_DRIVE",
        activeComponents: ["REFRESH_COUNTER", "SENSE_AMPS", "DATA_OUTPUT_REG"],
        activeWires: [],
        dataOutputRegister: data,
        lastReadData: data,
      });
    } else {
      transitionToIdle(set, {
        currentLifecycleStep: "BUS_DRIVE",
        dataOutputRegister: data,
        lastReadData: data,
      });
    }
  }, 500);
},

handleBurstReadComplete: (state: SimulationState, burstData: number[]) => {
  // Animate each data transfer sequentially
  burstData.forEach((data, index) => {
    setTimeout(() => {
      set({
        activeWires: ["DATA_BUS"],
        dataTransferDirection: "MEMORY_TO_CPU",
        dataTransferValue: data,
      });
      
      // Update corresponding register after animation
      setTimeout(() => {
        const registerKey = `R${index}` as keyof typeof state.cpuRegisters;
        set({
          cpuRegisters: {
            ...state.cpuRegisters,
            [registerKey]: data,
          },
        });
      }, 500);
    }, index * 600); // 600ms per transfer (500ms animation + 100ms gap)
  });
  
  // Complete operation after all transfers
  setTimeout(() => {
    set({ activeWires: [] });
    transitionToIdle(set, {
      currentLifecycleStep: "BUS_DRIVE",
    });
  }, burstData.length * 600);
},
```

### CPU Register State

**Location**: `src/lib/types.ts`

Add CPU register state to SimulationState:

```typescript
export interface SimulationState {
  // ... existing fields ...
  
  // CPU Registers for burst read data
  cpuRegisters: {
    R0: number;
    R1: number;
    R2: number;
    R3: number;
    R4: number;
    R5: number;
    R6: number;
    R7: number;
  };
  
  // Data bus animation state
  dataTransferDirection: "MEMORY_TO_CPU" | "CPU_TO_MEMORY" | null;
  dataTransferValue: number | null;
}
```

**Initial State**:

```typescript
export const initialState: SimulationState = {
  // ... existing fields ...
  
  cpuRegisters: {
    R0: 0,
    R1: 0,
    R2: 0,
    R3: 0,
    R4: 0,
    R5: 0,
    R6: 0,
    R7: 0,
  },
  
  dataTransferDirection: null,
  dataTransferValue: null,
};
```

## Performance Considerations

### Burst vs. Distributed Trade-offs

**Burst Refresh**:
- Pros: Simple logic, high efficiency during work period
- Cons: Long pause (16 * 60ns = 960ns), noticeable stall

**Distributed Refresh**:
- Pros: Minimal per-refresh pause (60ns), smoother operation
- Cons: More frequent interruptions, complex scheduling

### Optimization Strategies

1. **Lazy Bank Precharge**: Only precharge banks that are actually active
2. **Refresh During Idle**: Schedule distributed refreshes during natural idle periods
3. **Batch Updates**: Update all banks' rows in single memory matrix operation

## Migration Path

1. Remove old refresh controls from left panel
2. Add refresh config button to header
3. Implement refresh scheduler
4. Update FSM to use scheduler
5. Remove manual refresh actions
6. Update visual components
7. Test both refresh methods
8. Document new behavior

## Summary

This design provides a realistic, fully automated refresh system that:
- Matches real SDRAM behavior
- Provides educational value through configurable methods
- Guarantees data integrity through priority scheduling
- Simplifies UI by removing manual controls
- Maintains clean separation of concerns
