"use client"

import type React from "react"

import { useSimulationStore } from "@/store/simulation-store"
import { cn } from "@/lib/utils"

interface MemoryBlockProps {
  x: number
  y: number
  isActive: boolean
  activeComponents: string[]
  showCircuitView: boolean
  onComponentHover?: (componentId: string, e: React.MouseEvent) => void
  onComponentLeave?: () => void
  onComponentClick?: (componentId: string, e: React.MouseEvent) => void
  isCtrlPressed?: boolean
}

export function MemoryBlock({
  x,
  y,
  isActive,
  activeComponents,
  showCircuitView,
  onComponentHover,
  onComponentLeave,
  onComponentClick,
  isCtrlPressed,
}: MemoryBlockProps) {
  const {
    memoryMatrix,
    currentAddress,
    banks,
    dataOutputRegister,
    dataInputRegister,
    hiddenRefresh,
    refreshRowCounter,
    fsmState,
    isRefreshing,
  } = useSimulationStore()

  const activeRow = currentAddress?.row ?? -1
  const activeCol = currentAddress?.column ?? -1
  const activeBank = currentAddress?.bank ?? 0

  const displaySize = 16
  const cellSize = 18

  const senseAmpState = banks[activeBank]?.activeRow !== null
  const rowBufferData = banks[activeBank]?.activeRow

  const isHiddenRefreshing = fsmState === "HIDDEN_REFRESH"
  const currentRefreshRow = refreshRowCounter % displaySize

  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect
        x={0}
        y={0}
        width={400}
        height={500}
        rx={8}
        fill="url(#memoryGradient)"
        stroke={isActive ? "#f97316" : "currentColor"}
        strokeWidth={isActive ? 2 : 1}
        className="transition-all duration-300"
        filter={isActive ? "url(#glow)" : undefined}
      />

      <text x={200} y={25} textAnchor="middle" className="fill-foreground text-sm font-bold">
        SDRAM Memory Array
      </text>

      {isHiddenRefreshing && (
        <g transform="translate(320, 10)">
          <rect x={0} y={0} width={70} height={20} rx={4} fill="#8b5cf6" fillOpacity={0.3} stroke="#8b5cf6" />
          <text x={35} y={14} textAnchor="middle" className="fill-purple-400 text-[9px] font-medium">
            REFRESHING
          </text>
        </g>
      )}

      <g transform="translate(10, 35)">
        <text className="fill-muted-foreground text-[10px]">Active Bank:</text>
        <g transform="translate(70, -8)">
          {[0, 1, 2, 3].map((b) => (
            <rect
              key={b}
              x={b * 25}
              y={0}
              width={20}
              height={16}
              rx={3}
              fill={banks[b].isActive ? "#22c55e" : "currentColor"}
              fillOpacity={banks[b].isActive ? 0.3 : 0.1}
              stroke={banks[b].isActive ? "#22c55e" : "currentColor"}
              strokeOpacity={0.5}
            />
          ))}
          {[0, 1, 2, 3].map((b) => (
            <text
              key={b}
              x={b * 25 + 10}
              y={12}
              textAnchor="middle"
              className={cn("text-[9px] font-mono", banks[b].isActive ? "fill-green-500" : "fill-muted-foreground")}
            >
              {b}
            </text>
          ))}
        </g>
      </g>

      <g
        transform="translate(10, 60)"
        onMouseEnter={(e) => onComponentHover?.("ROW_DECODER", e)}
        onMouseLeave={onComponentLeave}
        onClick={(e) => onComponentClick?.("ROW_DECODER", e)}
        className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
      >
        <rect
          x={0}
          y={0}
          width={50}
          height={300}
          rx={4}
          fill={activeComponents.includes("ROW_DECODER") ? "#ef4444" : "currentColor"}
          fillOpacity={activeComponents.includes("ROW_DECODER") ? 0.2 : 0.1}
          stroke={activeComponents.includes("ROW_DECODER") ? "#ef4444" : "currentColor"}
          strokeOpacity={0.5}
        />
        <text
          x={25}
          y={150}
          textAnchor="middle"
          className="fill-foreground text-[9px] font-medium"
          transform="rotate(-90, 25, 150)"
        >
          Row Decoder (12→4096)
        </text>

        {Array.from({ length: 8 }).map((_, i) => {
          const isActiveWL = activeRow % displaySize === i * 2
          const isRefreshingRow = isHiddenRefreshing && currentRefreshRow === i * 2
          return (
            <line
              key={i}
              x1={50}
              y1={20 + i * 35}
              x2={70}
              y2={20 + i * 35}
              stroke={isRefreshingRow ? "#8b5cf6" : isActiveWL ? "#ef4444" : "currentColor"}
              strokeWidth={isRefreshingRow || isActiveWL ? 2 : 1}
              strokeOpacity={isRefreshingRow || isActiveWL ? 1 : 0.3}
              className={isRefreshingRow ? "animate-pulse" : ""}
            />
          )
        })}
      </g>

      <g transform="translate(70, 60)">
        <text className="fill-muted-foreground text-[9px]">Memory Cell Array</text>

        <g transform="translate(0, 12)">
          {memoryMatrix.slice(0, displaySize).map((row, rowIdx) => (
            <g key={rowIdx}>
              {row.slice(0, displaySize).map((cell, colIdx) => {
                const isActiveCell = activeRow % displaySize === rowIdx && activeCol % displaySize === colIdx
                const isActiveRowCell = activeRow % displaySize === rowIdx
                const isRefreshingRowCell = isHiddenRefreshing && currentRefreshRow === rowIdx

                return (
                  <g key={`${rowIdx}-${colIdx}`}>
                    <rect
                      x={colIdx * cellSize}
                      y={rowIdx * cellSize}
                      width={cellSize - 2}
                      height={cellSize - 2}
                      rx={2}
                      fill={
                        isActiveCell
                          ? "#22c55e"
                          : isRefreshingRowCell
                            ? "#8b5cf6"
                            : isActiveRowCell
                              ? "#3b82f6"
                              : cell.charged
                                ? "#f97316"
                                : "currentColor"
                      }
                      fillOpacity={
                        isActiveCell
                          ? 0.5
                          : isRefreshingRowCell
                            ? 0.4
                            : isActiveRowCell
                              ? 0.2
                              : cell.charged
                                ? 0.3
                                : 0.1
                      }
                      stroke={
                        isActiveCell
                          ? "#22c55e"
                          : isRefreshingRowCell
                            ? "#8b5cf6"
                            : isActiveRowCell
                              ? "#3b82f6"
                              : "currentColor"
                      }
                      strokeOpacity={0.3}
                      className={cn("transition-all duration-150", isRefreshingRowCell && "animate-pulse")}
                    />
                    {showCircuitView && (
                      <g transform={`translate(${colIdx * cellSize + 3}, ${rowIdx * cellSize + 3})`}>
                        <line x1={6} y1={2} x2={6} y2={6} stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.5} />
                        <line x1={3} y1={6} x2={9} y2={6} stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.5} />
                        <line x1={3} y1={8} x2={9} y2={8} stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.5} />
                        <line
                          x1={6}
                          y1={8}
                          x2={6}
                          y2={12}
                          stroke="currentColor"
                          strokeWidth={0.5}
                          strokeOpacity={0.5}
                        />
                      </g>
                    )}
                  </g>
                )
              })}
            </g>
          ))}
        </g>

        <text x={-5} y={150} className="fill-muted-foreground text-[8px]" transform="rotate(-90, -5, 150)">
          Rows
        </text>
        <text x={145} y={displaySize * cellSize + 22} textAnchor="middle" className="fill-muted-foreground text-[8px]">
          Columns
        </text>
      </g>

      <g
        transform="translate(70, 365)"
        onMouseEnter={(e) => onComponentHover?.("SENSE_AMPS", e)}
        onMouseLeave={onComponentLeave}
        onClick={(e) => onComponentClick?.("SENSE_AMPS", e)}
        className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
      >
        <rect
          x={0}
          y={0}
          width={displaySize * cellSize}
          height={40}
          rx={4}
          fill={
            isHiddenRefreshing
              ? "#8b5cf6"
              : activeComponents.includes("SENSE_AMPS")
                ? "#8b5cf6"
                : senseAmpState
                  ? "#8b5cf6"
                  : "currentColor"
          }
          fillOpacity={
            isHiddenRefreshing ? 0.4 : activeComponents.includes("SENSE_AMPS") ? 0.3 : senseAmpState ? 0.15 : 0.1
          }
          stroke={
            isHiddenRefreshing
              ? "#8b5cf6"
              : activeComponents.includes("SENSE_AMPS")
                ? "#8b5cf6"
                : senseAmpState
                  ? "#8b5cf6"
                  : "currentColor"
          }
          strokeWidth={isHiddenRefreshing || senseAmpState ? 2 : 1}
          strokeOpacity={0.5}
          className={cn("transition-all duration-300", isHiddenRefreshing && "animate-pulse")}
        />
        <text
          x={(displaySize * cellSize) / 2}
          y={14}
          textAnchor="middle"
          className="fill-foreground text-[9px] font-medium"
        >
          Sense Amplifiers (Row Buffer)
        </text>

        <g transform={`translate(${(displaySize * cellSize) / 2 - 70}, 20)`}>
          <rect
            x={0}
            y={0}
            width={140}
            height={16}
            rx={3}
            fill={isHiddenRefreshing ? "#8b5cf6" : senseAmpState ? "#8b5cf6" : "currentColor"}
            fillOpacity={isHiddenRefreshing ? 0.4 : senseAmpState ? 0.3 : 0.1}
          />
          <text
            x={70}
            y={12}
            textAnchor="middle"
            className={cn(
              "text-[9px] font-mono font-medium",
              isHiddenRefreshing ? "fill-purple-300" : senseAmpState ? "fill-purple-400" : "fill-muted-foreground",
            )}
          >
            {isHiddenRefreshing
              ? `REFRESHING ROW ${currentRefreshRow}`
              : senseAmpState
                ? `ROW ${rowBufferData} LATCHED`
                : "EMPTY (PRECHARGED)"}
          </text>
          {(senseAmpState || isHiddenRefreshing) && activeComponents.includes("SENSE_AMPS") && (
            <circle cx={8} cy={8} r={3} fill="#8b5cf6" className="animate-pulse" />
          )}
        </g>

        {isHiddenRefreshing && (
          <g transform={`translate(${displaySize * cellSize - 60}, 3)`}>
            <text className="fill-muted-foreground text-[7px]">CAS:0 RAS:cycling</text>
          </g>
        )}
      </g>

      <g
        transform="translate(70, 415)"
        onMouseEnter={(e) => onComponentHover?.("COLUMN_DECODER", e)}
        onMouseLeave={onComponentLeave}
        onClick={(e) => onComponentClick?.("COLUMN_DECODER", e)}
        className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
      >
        <rect
          x={0}
          y={0}
          width={displaySize * cellSize}
          height={30}
          rx={4}
          fill={activeComponents.includes("COLUMN_DECODER") ? "#22c55e" : "currentColor"}
          fillOpacity={activeComponents.includes("COLUMN_DECODER") ? 0.2 : 0.1}
          stroke={activeComponents.includes("COLUMN_DECODER") ? "#22c55e" : "currentColor"}
          strokeOpacity={0.5}
        />
        <text
          x={(displaySize * cellSize) / 2}
          y={18}
          textAnchor="middle"
          className="fill-foreground text-[9px] font-medium"
        >
          Column Decoder (10→1024)
        </text>
      </g>

      <g transform="translate(70, 455)">
        <g
          onMouseEnter={(e) => onComponentHover?.("DATA_OUTPUT_REG", e)}
          onMouseLeave={onComponentLeave}
          onClick={(e) => onComponentClick?.("DATA_OUTPUT_REG", e)}
          className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
        >
          <rect
            x={0}
            y={0}
            width={130}
            height={35}
            rx={4}
            fill={activeComponents.includes("DATA_OUTPUT_REG") ? "#22c55e" : "currentColor"}
            fillOpacity={activeComponents.includes("DATA_OUTPUT_REG") ? 0.2 : 0.1}
            stroke={activeComponents.includes("DATA_OUTPUT_REG") ? "#22c55e" : "currentColor"}
            strokeOpacity={0.5}
          />
          <text x={65} y={13} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
            Data Output
          </text>
          <text x={65} y={26} textAnchor="middle" className="fill-muted-foreground text-[8px] font-mono">
            0x{dataOutputRegister.toString(16).padStart(2, "0").toUpperCase()}
          </text>
          {hiddenRefresh.priorReadDataValid && isHiddenRefreshing && (
            <g transform="translate(100, 5)">
              <rect x={0} y={0} width={26} height={10} rx={2} fill="#22c55e" fillOpacity={0.3} />
              <text x={13} y={8} textAnchor="middle" className="fill-green-400 text-[6px] font-medium">
                VALID
              </text>
            </g>
          )}
        </g>

        <g
          onMouseEnter={(e) => onComponentHover?.("DATA_INPUT_REG", e)}
          onMouseLeave={onComponentLeave}
          onClick={(e) => onComponentClick?.("DATA_INPUT_REG", e)}
          className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
        >
          <rect
            x={140}
            y={0}
            width={130}
            height={35}
            rx={4}
            fill={activeComponents.includes("DATA_INPUT_REG") ? "#f97316" : "currentColor"}
            fillOpacity={activeComponents.includes("DATA_INPUT_REG") ? 0.2 : 0.1}
            stroke={activeComponents.includes("DATA_INPUT_REG") ? "#f97316" : "currentColor"}
            strokeOpacity={0.5}
          />
          <text x={205} y={13} textAnchor="middle" className="fill-foreground text-[9px] font-medium">
            Data Input
          </text>
          <text x={205} y={26} textAnchor="middle" className="fill-muted-foreground text-[8px] font-mono">
            0x{dataInputRegister.toString(16).padStart(2, "0").toUpperCase()}
          </text>
        </g>
      </g>
    </g>
  )
}
