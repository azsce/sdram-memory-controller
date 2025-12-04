"use client";

import type React from "react";

import { useState, useCallback } from "react";
import { useSimulationStore } from "@/src/store/simulation-store";
import { useUIStore } from "@/src/store/ui-store";
import { Button } from "@/src/components/ui/button";
import { cn } from "@/src/lib/utils";
import { Search, Pencil, Shuffle, BookOpen, ChevronRight, RefreshCw } from "lucide-react";
import { logger } from "@/src/utils/logger";

// Quick address presets
const ADDRESS_PRESETS = [
  0x00000000, 0x00001000, 0x00002000, 0x00003000, 0x01000000, 0x01001000, 0x02000000, 0x03000000,
];

// Data pattern presets
const DATA_PATTERNS = [
  { label: "0x00", value: 0x00 },
  { label: "0xFF", value: 0xff },
  { label: "0xAA", value: 0xaa },
  { label: "0x55", value: 0x55 },
];

function Section({ title, children }: Readonly<{ title: string; children: React.ReactNode }>) {
  return (
    <div className="border border-border rounded bg-card/50">
      <div className="px-2 py-1 border-b border-border bg-muted/30">
        <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">{title}</span>
      </div>
      <div className="p-2 space-y-1.5">{children}</div>
    </div>
  );
}

export function LeftPanel() {
  const {
    cpuState,
    fsmState,
    lastReadData,
    currentAddress,
    banks,
    initiateRead,
    initiateWrite,
    cancelOperation,
    decomposeAddress,
    forceState,
    errors,
    refreshMode,
    setRefreshMode,
    hiddenRefresh,
    refreshCounter,
    nextRefreshTick,
    tick,
    totalRowsToRefresh,
    setTotalRowsToRefresh,
    initiateHiddenRefresh,
    isRefreshing,
    refreshRowCounter,
  } = useSimulationStore();

  const { transitionMode, setTransitionMode } = useUIStore();

  const [selectedBank, setSelectedBank] = useState(0);
  const [selectedRow, setSelectedRow] = useState(0);
  const [selectedColumn, setSelectedColumn] = useState(0);
  const [selectedData, setSelectedData] = useState(0x55);

  const handleRead = useCallback(() => {
    const address = {
      bank: selectedBank,
      row: selectedRow,
      column: selectedColumn,
      fullAddress: (selectedBank << 24) | (selectedRow << 12) | selectedColumn,
    };
    initiateRead(address);
  }, [selectedBank, selectedRow, selectedColumn, initiateRead]);

  const handleWrite = useCallback(() => {
    const address = {
      bank: selectedBank,
      row: selectedRow,
      column: selectedColumn,
      fullAddress: (selectedBank << 24) | (selectedRow << 12) | selectedColumn,
    };
    initiateWrite(address, selectedData);
  }, [selectedBank, selectedRow, selectedColumn, selectedData, initiateWrite]);

  const handleQuickAddress = useCallback(
    (addr: number) => {
      const decomposed = decomposeAddress(addr);
      setSelectedBank(decomposed.bank);
      setSelectedRow(decomposed.row);
      setSelectedColumn(decomposed.column);
    },
    [decomposeAddress]
  );

  const handleRandomAccess = useCallback(() => {
    const addr = Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]);
    const decomposed = decomposeAddress(addr);
    setSelectedBank(decomposed.bank);
    setSelectedRow(decomposed.row);
    setSelectedColumn(decomposed.column);
    const shouldRead = crypto.getRandomValues(new Uint8Array(1))[0] > 127;
    if (shouldRead) {
      initiateRead(decomposed);
    } else {
      const randomData = crypto.getRandomValues(new Uint8Array(1))[0];
      initiateWrite(decomposed, randomData);
    }
  }, [decomposeAddress, initiateRead, initiateWrite]);

  return (
    <div className="h-full overflow-y-auto p-2 space-y-2 bg-card">
      {/* CPU Status - Compact */}
      <Section title="CPU Status">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground">State:</span>
          <span
            className={cn(
              "text-[10px] font-mono px-1.5 py-0.5 rounded",
              cpuState === "IDLE" && "bg-green-500/20 text-green-500",
              cpuState === "BUSY" && "bg-yellow-500/20 text-yellow-500",
              cpuState === "STALLED" && "bg-orange-500/20 text-orange-500",
              cpuState === "ERROR" && "bg-red-500/20 text-red-500"
            )}
          >
            {cpuState}
          </span>
        </div>

        {currentAddress && (
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-muted-foreground">Addr:</span>
            <span className="font-mono">
              0x{currentAddress.fullAddress.toString(16).padStart(8, "0").toUpperCase()} (B{currentAddress.bank}/R
              {currentAddress.row}/C{currentAddress.column})
            </span>
          </div>
        )}

        {lastReadData !== null && (
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-muted-foreground">Last Read:</span>
            <span className="font-mono font-medium text-green-500">
              0x{lastReadData.toString(16).padStart(2, "0").toUpperCase()}
            </span>
          </div>
        )}

        {errors.length > 0 && (
          <div className="p-1 bg-red-500/10 rounded text-[10px] text-red-500">{errors[errors.length - 1].message}</div>
        )}
      </Section>

      {/* Address Selection - Compact */}
      <Section title="Address">
        {/* Bank */}
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-muted-foreground w-8">Bank:</span>
          <div className="flex-1 grid grid-cols-4 gap-0.5">
            {[0, 1, 2, 3].map(bank => (
              <Button
                key={bank}
                variant={selectedBank === bank ? "default" : "outline"}
                size="sm"
                className="h-5 text-[10px] px-0"
                onClick={() => {
                  setSelectedBank(bank);
                }}
              >
                {bank}
                {banks[bank].activeRow !== null && <span className="ml-0.5 w-1 h-1 rounded-full bg-green-500" />}
              </Button>
            ))}
          </div>
        </div>

        {/* Row */}
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-muted-foreground w-8">Row:</span>
          <input
            type="range"
            min="0"
            max="4095"
            value={selectedRow}
            onChange={e => {
              setSelectedRow(Number(e.target.value));
            }}
            className="flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer"
          />
          <span className="text-[10px] font-mono w-10 text-right">{selectedRow}</span>
        </div>

        {/* Column */}
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-muted-foreground w-8">Col:</span>
          <input
            type="range"
            min="0"
            max="1023"
            value={selectedColumn}
            onChange={e => {
              setSelectedColumn(Number(e.target.value));
            }}
            className="flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer"
          />
          <span className="text-[10px] font-mono w-10 text-right">{selectedColumn}</span>
        </div>

        {/* Quick Addresses */}
        <div className="grid grid-cols-4 gap-0.5">
          {ADDRESS_PRESETS.slice(0, 4).map(addr => (
            <Button
              key={addr}
              variant="outline"
              size="sm"
              className="h-4 text-[8px] font-mono px-0 bg-transparent"
              onClick={() => {
                handleQuickAddress(addr);
              }}
            >
              {addr.toString(16).slice(0, 4)}
            </Button>
          ))}
        </div>
      </Section>

      {/* Data - Compact */}
      <Section title="Data (Write)">
        <div className="flex items-center gap-1">
          <input
            type="range"
            min="0"
            max="255"
            value={selectedData}
            onChange={e => {
              setSelectedData(Number(e.target.value));
            }}
            className="flex-1 h-1.5 bg-muted rounded-lg appearance-none cursor-pointer"
          />
          <span className="text-[10px] font-mono font-medium w-8 text-right">
            0x{selectedData.toString(16).padStart(2, "0").toUpperCase()}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-0.5">
          {DATA_PATTERNS.map(pattern => (
            <Button
              key={pattern.value}
              variant={selectedData === pattern.value ? "default" : "outline"}
              size="sm"
              className="h-5 text-[9px] font-mono px-0"
              onClick={() => {
                setSelectedData(pattern.value);
              }}
            >
              {pattern.label}
            </Button>
          ))}
          <Button
            variant="outline"
            size="sm"
            className="h-5 text-[9px] px-0 bg-transparent"
            onClick={() => {
              setSelectedData(crypto.getRandomValues(new Uint8Array(1))[0]);
            }}
          >
            Rnd
          </Button>
        </div>
      </Section>

      {/* Operations - Compact */}
      <Section title="Operations">
        <div className="grid grid-cols-2 gap-1">
          <Button onClick={handleRead} disabled={cpuState === "BUSY"} size="sm" className="h-7 text-[10px]">
            <Search className="w-3 h-3 mr-1" />
            Read
          </Button>
          <Button
            onClick={handleWrite}
            disabled={cpuState === "BUSY"}
            variant="secondary"
            size="sm"
            className="h-7 text-[10px]"
          >
            <Pencil className="w-3 h-3 mr-1" />
            Write
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <Button onClick={handleRandomAccess} variant="outline" size="sm" className="h-5 text-[9px] bg-transparent">
            <Shuffle className="w-2.5 h-2.5 mr-1" />
            Random
          </Button>
          <Button
            onClick={() => {
              for (let i = 0; i < 4; i++) {
                setTimeout(() => {
                  handleRead();
                }, i * 200);
              }
            }}
            variant="outline"
            size="sm"
            className="h-5 text-[9px] bg-transparent"
          >
            <BookOpen className="w-2.5 h-2.5 mr-1" />
            Burst
          </Button>
        </div>
        {cpuState === "BUSY" && (
          <Button onClick={cancelOperation} variant="destructive" size="sm" className="w-full h-5 text-[9px]">
            Cancel
          </Button>
        )}
      </Section>

      {/* Refresh Control */}
      <Section title="Refresh Control">
        {/* Refresh Mode Selection */}
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-muted-foreground w-10">Mode:</span>
          <div className="flex-1 grid grid-cols-3 gap-0.5">
            {(["AUTO", "HIDDEN", "SELF"] as const).map(mode => (
              <Button
                key={mode}
                variant={refreshMode === mode ? "default" : "outline"}
                size="sm"
                className={cn(
                  "h-5 text-[9px] px-0",
                  refreshMode === mode && mode === "HIDDEN" && "bg-purple-600 hover:bg-purple-700"
                )}
                onClick={() => {
                  setRefreshMode(mode);
                }}
              >
                {mode}
              </Button>
            ))}
          </div>
        </div>

        {/* Refresh Status */}
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-muted-foreground">Status:</span>
          <span
            className={cn(
              "font-mono px-1.5 py-0.5 rounded",
              isRefreshing ? "bg-purple-500/20 text-purple-400" : "bg-muted text-muted-foreground"
            )}
          >
            {(() => {
              if (!isRefreshing) return "IDLE";
              if (fsmState === "HIDDEN_REFRESH") return "HIDDEN";
              return "AUTO";
            })()}
          </span>
        </div>

        {/* Hidden Refresh Info */}
        {refreshMode === "HIDDEN" && (
          <>
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">Burst Rows:</span>
              <div className="flex items-center gap-1">
                <input
                  type="range"
                  min="1"
                  max="32"
                  value={totalRowsToRefresh}
                  onChange={e => {
                    setTotalRowsToRefresh(Number(e.target.value));
                  }}
                  className="w-16 h-1 bg-muted rounded-lg appearance-none cursor-pointer"
                />
                <span className="font-mono w-4 text-right">{totalRowsToRefresh}</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">Next Refresh:</span>
              <span className="font-mono">
                {tick >= nextRefreshTick ? (
                  <span className="text-orange-400">PENDING</span>
                ) : (
                  `T+${(nextRefreshTick - tick).toString()}`
                )}
              </span>
            </div>

            <div className="flex items-center justify-between text-[10px]">
              <span className="text-muted-foreground">Refreshed:</span>
              <span className="font-mono">{refreshCounter.toString()} cycles</span>
            </div>
          </>
        )}

        {/* Hidden Refresh Progress */}
        {hiddenRefresh.isActive && (
          <div className="p-1.5 bg-purple-500/10 border border-purple-500/30 rounded space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-purple-400 font-medium flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" />
                Hidden Refresh Active
              </span>
            </div>
            <div className="flex items-center gap-1">
              <div className="flex-1 h-1.5 bg-purple-900/50 rounded-full overflow-hidden">
                <div
                  className="h-full bg-purple-500 transition-all duration-150"
                  style={{
                    width: `${String(((totalRowsToRefresh - hiddenRefresh.cyclesRemaining) / totalRowsToRefresh) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-[9px] font-mono text-purple-300">
                {hiddenRefresh.rowsRefreshed.toString()}/{totalRowsToRefresh.toString()}
              </span>
            </div>
            <div className="flex items-center justify-between text-[9px]">
              <span className="text-muted-foreground">Row Counter:</span>
              <span className="font-mono text-purple-300">{refreshRowCounter.toString()}</span>
            </div>
            {hiddenRefresh.priorReadDataValid && (
              <div className="flex items-center justify-between text-[9px]">
                <span className="text-muted-foreground">Prior Data Valid:</span>
                <span className="font-mono text-green-400">
                  0x{(hiddenRefresh.priorReadData ?? 0).toString(16).padStart(2, "0").toUpperCase()}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Manual Refresh Trigger */}
        {refreshMode === "HIDDEN" && !isRefreshing && fsmState === "IDLE" && (
          <Button
            onClick={() => {
              logger.log("[v0] Triggering hidden refresh manually");
              initiateHiddenRefresh();
            }}
            variant="outline"
            size="sm"
            className="w-full h-5 text-[9px] bg-purple-500/10 border-purple-500/30 text-purple-400 hover:bg-purple-500/20"
          >
            <RefreshCw className="w-2.5 h-2.5 mr-1" />
            Trigger Hidden Refresh
          </Button>
        )}
      </Section>

      {/* FSM Control - Compact */}
      <Section title="FSM Control">
        <div className="flex gap-0.5">
          {(["auto", "manual", "step"] as const).map(mode => {
            const actualMode = mode === "step" ? "step-by-step" : mode;
            return (
              <Button
                key={mode}
                variant={transitionMode === actualMode ? "default" : "outline"}
                size="sm"
                className="flex-1 h-5 text-[9px] capitalize px-0"
                onClick={() => {
                  setTransitionMode(actualMode);
                }}
              >
                {mode}
              </Button>
            );
          })}
        </div>
        {transitionMode !== "auto" && (
          <div className="grid grid-cols-3 gap-0.5">
            {(["IDLE", "PRECHARGE", "ACTIVE", "READ", "WRITE", "REFRESH", "HIDDEN_REFRESH"] as const).map(state => (
              <Button
                key={state}
                variant={fsmState === state ? "default" : "outline"}
                size="sm"
                className={cn("h-5 text-[8px] font-mono px-0", state === "HIDDEN_REFRESH" && "col-span-2")}
                onClick={() => {
                  forceState(state);
                }}
              >
                <ChevronRight className="w-2 h-2" />
                {state === "HIDDEN_REFRESH" ? "H_REF" : state.slice(0, 4)}
              </Button>
            ))}
          </div>
        )}
      </Section>

      {/* Bank Status - Compact Grid */}
      <Section title="Banks">
        <div className="grid grid-cols-4 gap-1">
          {banks.map(bank => (
            <div
              key={bank.id}
              className={cn(
                "p-1 rounded border text-center",
                bank.isActive ? "border-green-500/50 bg-green-500/10" : "border-border"
              )}
            >
              <div className="text-[10px] font-medium">B{bank.id}</div>
              <div className={cn("text-[8px]", bank.isActive ? "text-green-500" : "text-muted-foreground")}>
                {bank.isActive ? `R${(bank.activeRow ?? "").toString()}` : "IDLE"}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
