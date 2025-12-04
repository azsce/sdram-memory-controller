"use client";
import type { FSMState, ControlSignals } from "@/src/lib/types";
import { RegisterModule } from "@/src/components/circuit/modules/register-module";
import { MultiplexerModule } from "@/src/components/circuit/modules/multiplexer-module";
import { CounterModule } from "@/src/components/circuit/modules/counter-module";
import { FSMModule } from "@/src/components/circuit/modules/fsm-module";

interface ControllerBlockProps {
  readonly x: number;
  readonly y: number;
  readonly isActive: boolean;
  readonly fsmState: FSMState;
  readonly controlSignals: ControlSignals;
  readonly activeComponents: string[];
  readonly showCircuitView: boolean;
}

export function ControllerBlock({
  x,
  y,
  isActive,
  fsmState,
  controlSignals,
  activeComponents,
  showCircuitView,
}: ControllerBlockProps) {
  return (
    <g transform={`translate(${String(x)}, ${String(y)})`}>
      {/* Main Controller Block */}
      <rect
        x={0}
        y={0}
        width={300}
        height={400}
        rx={8}
        fill="url(#controllerGradient)"
        stroke={isActive ? "#22c55e" : "currentColor"}
        strokeWidth={isActive ? 2 : 1}
        className="transition-all duration-300"
        filter={isActive ? "url(#glow)" : undefined}
      />

      {/* Title */}
      <text x={150} y={25} textAnchor="middle" className="fill-foreground text-sm font-bold">
        Memory Controller
      </text>

      {/* Address Path Section */}
      <g transform="translate(10, 40)">
        <text className="fill-muted-foreground text-[10px] font-medium">Address Path</text>

        {/* Address Register */}
        <RegisterModule
          x={0}
          y={15}
          width={130}
          height={35}
          label="ADDR_REG"
          bits={12}
          isActive={activeComponents.includes("ADDRESS_REG")}
          showInternal={showCircuitView}
        />

        {/* Row Address Mux */}
        <MultiplexerModule
          x={0}
          y={60}
          width={130}
          height={40}
          label="ROW_MUX"
          inputs={["ADDR", "REF"]}
          isActive={activeComponents.includes("ROW_MUX")}
          showInternal={showCircuitView}
        />

        {/* Row Address Latch */}
        <RegisterModule
          x={0}
          y={110}
          width={130}
          height={35}
          label="ROW_LATCH"
          bits={12}
          isActive={activeComponents.includes("ROW_LATCH")}
          showInternal={showCircuitView}
        />
      </g>

      {/* Control & Timing Section */}
      <g transform="translate(150, 40)">
        <text className="fill-muted-foreground text-[10px] font-medium">Control Logic</text>

        {/* Refresh Counter */}
        <CounterModule
          x={0}
          y={15}
          width={130}
          height={35}
          label="REF_CNTR"
          bits={12}
          isActive={activeComponents.includes("REFRESH_COUNTER")}
          showInternal={showCircuitView}
        />

        {/* Column Counter */}
        <CounterModule
          x={0}
          y={60}
          width={130}
          height={35}
          label="COL_CNTR"
          bits={10}
          isActive={activeComponents.includes("COLUMN_COUNTER")}
          showInternal={showCircuitView}
        />

        {/* FSM */}
        <FSMModule
          x={0}
          y={105}
          width={130}
          height={50}
          currentState={fsmState}
          isActive={activeComponents.includes("FSM")}
        />
      </g>

      {/* Control Signals Display */}
      <g transform="translate(10, 210)">
        <text className="fill-muted-foreground text-[10px] font-medium">Control Signals</text>

        <g transform="translate(0, 15)">
          {/* RAS_N */}
          <rect
            x={0}
            y={0}
            width={65}
            height={24}
            rx={3}
            fill={controlSignals.RAS_N === 0 ? "#ef4444" : "currentColor"}
            fillOpacity={controlSignals.RAS_N === 0 ? 0.3 : 0.1}
            stroke={controlSignals.RAS_N === 0 ? "#ef4444" : "currentColor"}
            strokeOpacity={0.5}
          />
          <text x={32} y={16} textAnchor="middle" className="text-[10px] font-mono fill-foreground">
            RAS̄: {controlSignals.RAS_N}
          </text>

          {/* CAS_N */}
          <rect
            x={70}
            y={0}
            width={65}
            height={24}
            rx={3}
            fill={controlSignals.CAS_N === 0 ? "#f97316" : "currentColor"}
            fillOpacity={controlSignals.CAS_N === 0 ? 0.3 : 0.1}
            stroke={controlSignals.CAS_N === 0 ? "#f97316" : "currentColor"}
            strokeOpacity={0.5}
          />
          <text x={102} y={16} textAnchor="middle" className="text-[10px] font-mono fill-foreground">
            CAS̄: {controlSignals.CAS_N}
          </text>

          {/* WE_N */}
          <rect
            x={140}
            y={0}
            width={65}
            height={24}
            rx={3}
            fill={controlSignals.WE_N === 0 ? "#eab308" : "currentColor"}
            fillOpacity={controlSignals.WE_N === 0 ? 0.3 : 0.1}
            stroke={controlSignals.WE_N === 0 ? "#eab308" : "currentColor"}
            strokeOpacity={0.5}
          />
          <text x={172} y={16} textAnchor="middle" className="text-[10px] font-mono fill-foreground">
            WĒ: {controlSignals.WE_N}
          </text>

          {/* CS_N */}
          <rect
            x={210}
            y={0}
            width={65}
            height={24}
            rx={3}
            fill={controlSignals.CS_N === 0 ? "#8b5cf6" : "currentColor"}
            fillOpacity={controlSignals.CS_N === 0 ? 0.3 : 0.1}
            stroke={controlSignals.CS_N === 0 ? "#8b5cf6" : "currentColor"}
            strokeOpacity={0.5}
          />
          <text x={242} y={16} textAnchor="middle" className="text-[10px] font-mono fill-foreground">
            CS̄: {controlSignals.CS_N}
          </text>
        </g>
      </g>

      {/* Data Path Section */}
      <g transform="translate(10, 280)">
        <text className="fill-muted-foreground text-[10px] font-medium">Data Path</text>

        {/* Data Input Register */}
        <RegisterModule
          x={0}
          y={15}
          width={130}
          height={35}
          label="DIN_REG"
          bits={8}
          isActive={activeComponents.includes("DATA_INPUT_REG")}
          showInternal={showCircuitView}
        />

        {/* Data Output Register */}
        <RegisterModule
          x={145}
          y={15}
          width={130}
          height={35}
          label="DOUT_REG"
          bits={8}
          isActive={activeComponents.includes("DATA_OUTPUT_REG")}
          showInternal={showCircuitView}
        />
      </g>

      {/* Data FIFO Visualization */}
      <g transform="translate(10, 345)">
        <text className="fill-muted-foreground text-[10px] font-medium">Read FIFO</text>
        <g transform="translate(0, 12)">
          {[0, 1, 2, 3].map(i => (
            <rect
              key={i}
              x={i * 68}
              y={0}
              width={60}
              height={28}
              rx={3}
              fill="currentColor"
              fillOpacity={0.1}
              stroke="currentColor"
              strokeOpacity={0.3}
            />
          ))}
          {[0, 1, 2, 3].map(i => (
            <text
              key={i}
              x={i * 68 + 30}
              y={18}
              textAnchor="middle"
              className="text-[9px] font-mono fill-muted-foreground"
            >
              Word {i}
            </text>
          ))}
        </g>
      </g>
    </g>
  );
}
