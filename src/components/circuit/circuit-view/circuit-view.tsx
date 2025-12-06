"use client";

import { useSimulationStore } from "@/src/store/simulation-store";
import { useUIStore } from "@/src/store/ui-store";
import { ComponentTooltip } from "@/src/components/circuit/component-tooltip";
import { useComponentTooltip } from "../use-component-tooltip";
import { SvgDefs } from "./svg-defs";
import { BackgroundGrid } from "./background-grid";
import { ZoneLabels } from "./zone-labels";
import { SignalLegend } from "./signal-legend";
import { CPUZone } from "./cpu-zone";
import { ControllerZone } from "./controller-zone";
import { MemoryZone } from "./memory-zone";
import { BusWires } from "./bus-wires";
import { createMouseEnterHandler, createClickHandler, isControllerActive, isMemoryActive } from "./utils";

export function CircuitView() {
  const {
    tick,
    fsmState,
    controlSignals,
    activeComponents,
    activeWires,
    currentAddress,
    dataOutputRegister,
    cpuState,
    cpuRegisters,
    refreshState,
    refreshConfig,
    dataBusAnimation,
  } = useSimulationStore();

  const { viewMode } = useUIStore();

  const { tooltip, handleMouseEnter, handleMouseLeave, handleClick, closeTooltip, isCtrlPressed } =
    useComponentTooltip();

  const isAddressBusActive = activeWires.includes("ADDRESS_BUS");
  const isDataBusActive = activeWires.includes("DATA_BUS");
  const isControlBusActive = controlSignals.CS_N === 0;

  return (
    <div className="w-full h-full min-h-[600px] p-8 flex items-center justify-center">
      <svg viewBox="0 0 1200 700" className="w-full h-full max-w-[1200px]" style={{ minWidth: 800 }}>
        <SvgDefs />
        <BackgroundGrid />
        <ZoneLabels />

        <CPUZone
          isActive={activeComponents.includes("CPU")}
          cpuState={cpuState}
          currentAddress={currentAddress?.fullAddress ?? 0}
          dataValue={dataOutputRegister}
          cpuRegisters={cpuRegisters}
          burstProgress={dataBusAnimation.burstProgress}
          onMouseEnter={createMouseEnterHandler("CPU", handleMouseEnter)}
          onMouseLeave={handleMouseLeave}
          onClick={createClickHandler("CPU", handleClick)}
          isCtrlPressed={isCtrlPressed}
        />

        <BusWires
          isAddressBusActive={isAddressBusActive}
          isDataBusActive={isDataBusActive}
          isControlBusActive={isControlBusActive}
          fsmState={fsmState}
          controlSignals={controlSignals}
          dataBusAnimation={dataBusAnimation}
        />

        <ControllerZone
          isActive={isControllerActive(activeComponents)}
          fsmState={fsmState}
          controlSignals={controlSignals}
          activeComponents={activeComponents}
          showCircuitView={viewMode === "circuit"}
          refreshState={refreshState}
          refreshConfig={refreshConfig}
          isBlockingCPU={cpuState === "STALLED" && refreshState.isRefreshing}
          currentTick={tick}
          onMouseEnter={createMouseEnterHandler("CONTROLLER", handleMouseEnter)}
          onMouseLeave={handleMouseLeave}
          onClick={createClickHandler("CONTROLLER", handleClick)}
          isCtrlPressed={isCtrlPressed}
        />

        <MemoryZone
          isActive={isMemoryActive(activeComponents)}
          activeComponents={activeComponents}
          showCircuitView={viewMode === "circuit"}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={handleClick}
          isCtrlPressed={isCtrlPressed}
          onComponentHover={handleMouseEnter}
          onComponentLeave={handleMouseLeave}
          onComponentClick={handleClick}
        />

        <SignalLegend />
      </svg>

      {tooltip !== null && (
        <ComponentTooltip componentId={tooltip.componentId} x={tooltip.x} y={tooltip.y} onClose={closeTooltip} />
      )}
    </div>
  );
}
