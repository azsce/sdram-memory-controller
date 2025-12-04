"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { useUIStore } from "@/src/store/ui-store";
import { CPUBlock } from "@/src/components/circuit/blocks/cpu-block";
import { ControllerBlock } from "@/src/components/circuit/blocks/controller-block";
import { MemoryBlock } from "@/src/components/circuit/blocks/memory-block";
import { AnimatedWire } from "@/src/components/circuit/primitives/animated-wire";
import { ComponentTooltip } from "@/src/components/circuit/component-tooltip";
import { useComponentTooltip } from "./use-component-tooltip";

export function CircuitView() {
  const { fsmState, controlSignals, activeComponents, activeWires, currentAddress, dataOutputRegister, cpuState } =
    useSimulationStore();

  const { viewMode } = useUIStore();

  const { tooltip, handleMouseEnter, handleMouseLeave, handleClick, closeTooltip, isCtrlPressed } =
    useComponentTooltip();

  // Type-safe wrapper functions for SVG elements
  const createMouseEnterHandler = (componentId: string) => (e: React.MouseEvent<SVGGElement>) => {
    handleMouseEnter(componentId, e);
  };

  const createClickHandler = (componentId: string) => (e: React.MouseEvent<SVGGElement>) => {
    handleClick(componentId, e);
  };

  const isAddressBusActive = activeWires.includes("ADDRESS_BUS");
  const isDataBusActive = activeWires.includes("DATA_BUS");
  const isControlBusActive = controlSignals.CS_N === 0;

  return (
    <div className="w-full h-full min-h-[600px] p-8 flex items-center justify-center">
      <svg viewBox="0 0 1200 700" className="w-full h-full max-w-[1200px]" style={{ minWidth: 800 }}>
        <defs>
          {/* Gradients for components */}
          <linearGradient id="cpuGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="controllerGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#22c55e" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#22c55e" stopOpacity="0.05" />
          </linearGradient>
          <linearGradient id="memoryGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f97316" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#f97316" stopOpacity="0.05" />
          </linearGradient>

          {/* Glow filter for active components */}
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Arrow marker */}
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="currentColor" className="text-muted-foreground" />
          </marker>

          <marker id="arrowhead-active" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#22c55e" />
          </marker>
        </defs>

        {/* Background grid */}
        <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeOpacity="0.05" strokeWidth="0.5" />
        </pattern>
        <rect width="100%" height="100%" fill="url(#grid)" />

        {/* Title Labels */}
        <text x="120" y="40" className="fill-muted-foreground text-sm font-medium">
          ZONE A: CPU (Master)
        </text>
        <text x="420" y="40" className="fill-muted-foreground text-sm font-medium">
          ZONE B: Memory Controller
        </text>
        <text x="850" y="40" className="fill-muted-foreground text-sm font-medium">
          ZONE C: SDRAM
        </text>

        <g
          onMouseEnter={createMouseEnterHandler("CPU")}
          onMouseLeave={handleMouseLeave}
          onClick={createClickHandler("CPU")}
          className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
        >
          <CPUBlock
            x={50}
            y={100}
            isActive={activeComponents.includes("CPU")}
            cpuState={cpuState}
            currentAddress={currentAddress?.fullAddress ?? 0}
            dataValue={dataOutputRegister}
          />
        </g>

        <AnimatedWire
          id="addr-bus-1"
          path="M 230 180 L 320 180"
          active={isAddressBusActive}
          signalType="address"
          label="ADDR[31:0]"
          labelPosition={{ x: 275, y: 170 }}
        />

        <AnimatedWire
          id="ctrl-bus-1"
          path="M 230 220 L 320 220"
          active={isControlBusActive}
          signalType="control"
          label="CTRL"
          labelPosition={{ x: 275, y: 210 }}
        />

        <AnimatedWire
          id="data-bus-1"
          path="M 230 260 L 320 260"
          active={isDataBusActive}
          signalType="data"
          label="DATA[31:0]"
          labelPosition={{ x: 275, y: 250 }}
          bidirectional
        />

        <g
          onMouseEnter={createMouseEnterHandler("CONTROLLER")}
          onMouseLeave={handleMouseLeave}
          onClick={createClickHandler("CONTROLLER")}
          className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
        >
          <ControllerBlock
            x={320}
            y={100}
            isActive={activeComponents.some(c =>
              ["ADDRESS_REG", "ROW_MUX", "ROW_LATCH", "COLUMN_COUNTER", "REFRESH_COUNTER", "FSM"].includes(c)
            )}
            fsmState={fsmState}
            controlSignals={controlSignals}
            activeComponents={activeComponents}
            showCircuitView={viewMode === "circuit"}
          />
        </g>

        <AnimatedWire
          id="addr-bus-2"
          path="M 620 160 L 720 160"
          active={controlSignals.RAS_N === 0 || controlSignals.CAS_N === 0}
          signalType="address"
          label="A[11:0], BA[1:0]"
          labelPosition={{ x: 670, y: 150 }}
        />

        <AnimatedWire
          id="ctrl-bus-2"
          path="M 620 200 L 720 200"
          active={controlSignals.CS_N === 0}
          signalType="control"
          label="RAS/CAS/WE/CS"
          labelPosition={{ x: 670, y: 190 }}
        />

        <AnimatedWire
          id="data-bus-2"
          path="M 620 380 L 720 380"
          active={fsmState === "READ" || fsmState === "WRITE"}
          signalType="data"
          label="DQ[31:0]"
          labelPosition={{ x: 670, y: 370 }}
          bidirectional
        />

        <g
          onMouseEnter={createMouseEnterHandler("MEMORY")}
          onMouseLeave={handleMouseLeave}
          onClick={createClickHandler("MEMORY")}
          className={isCtrlPressed ? "cursor-help" : "cursor-pointer"}
        >
          <MemoryBlock
            x={720}
            y={100}
            isActive={activeComponents.some(c =>
              [
                "ROW_DECODER",
                "COLUMN_DECODER",
                "MEMORY_ARRAY",
                "SENSE_AMPS",
                "DATA_OUTPUT_REG",
                "DATA_INPUT_REG",
              ].includes(c)
            )}
            activeComponents={activeComponents}
            showCircuitView={viewMode === "circuit"}
            onComponentHover={handleMouseEnter}
            onComponentLeave={handleMouseLeave}
            onComponentClick={handleClick}
            isCtrlPressed={isCtrlPressed}
          />
        </g>

        <g transform="translate(50, 550)">
          <text className="fill-muted-foreground text-xs font-medium">Signal Legend:</text>
          <g transform="translate(0, 15)">
            <rect x="0" y="0" width="12" height="12" rx="2" fill="#3b82f6" />
            <text x="18" y="10" className="fill-muted-foreground text-[10px]">
              Address
            </text>

            <rect x="80" y="0" width="12" height="12" rx="2" fill="#ef4444" />
            <text x="98" y="10" className="fill-muted-foreground text-[10px]">
              Control
            </text>

            <rect x="160" y="0" width="12" height="12" rx="2" fill="#22c55e" />
            <text x="178" y="10" className="fill-muted-foreground text-[10px]">
              Data
            </text>

            <rect x="240" y="0" width="12" height="12" rx="2" fill="#f97316" />
            <text x="258" y="10" className="fill-muted-foreground text-[10px]">
              Active
            </text>
          </g>
        </g>
      </svg>

      {tooltip !== null && (
        <ComponentTooltip
          componentId={tooltip.componentId}
          x={tooltip.x}
          y={tooltip.y}
          onClose={closeTooltip}
        />
      )}
    </div>
  );
}
