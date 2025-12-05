"use client";
import { ControllerBlockHeader } from "./controller-block-header";
import { AddressPathSection } from "./address-path-section";
import { ControlLogicSection } from "./control-logic-section";
import { ControlSignalsDisplay } from "./control-signals-display";
import { DataPathSection } from "./data-path-section";
import { DataFifoVisualization } from "./data-fifo-visualization";
import { SECTION_POSITIONS } from "./constants";
import { createTransform } from "./utils";
import type { ControllerBlockProps } from "./types";

export function ControllerBlock({
  x,
  y,
  isActive,
  fsmState,
  controlSignals,
  activeComponents,
  showCircuitView,
}: Readonly<ControllerBlockProps>) {
  return (
    <g transform={createTransform(x, y)}>
      <ControllerBlockHeader isActive={isActive} />

      <g transform={createTransform(SECTION_POSITIONS.ADDRESS_PATH.x, SECTION_POSITIONS.ADDRESS_PATH.y)}>
        <AddressPathSection activeComponents={activeComponents} showCircuitView={showCircuitView} />
      </g>

      <g transform={createTransform(SECTION_POSITIONS.CONTROL_LOGIC.x, SECTION_POSITIONS.CONTROL_LOGIC.y)}>
        <ControlLogicSection
          activeComponents={activeComponents}
          showCircuitView={showCircuitView}
          fsmState={fsmState}
        />
      </g>

      <g transform={createTransform(SECTION_POSITIONS.CONTROL_SIGNALS.x, SECTION_POSITIONS.CONTROL_SIGNALS.y)}>
        <ControlSignalsDisplay controlSignals={controlSignals} />
      </g>

      <g transform={createTransform(SECTION_POSITIONS.DATA_PATH.x, SECTION_POSITIONS.DATA_PATH.y)}>
        <DataPathSection activeComponents={activeComponents} showCircuitView={showCircuitView} />
      </g>

      <g transform={createTransform(SECTION_POSITIONS.DATA_FIFO.x, SECTION_POSITIONS.DATA_FIFO.y)}>
        <DataFifoVisualization />
      </g>
    </g>
  );
}
