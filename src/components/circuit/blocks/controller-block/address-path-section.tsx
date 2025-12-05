"use client";
import { RegisterModule } from "@/src/components/circuit/modules/register-module";
import { MultiplexerModule } from "@/src/components/circuit/modules/multiplexer-module";
import type { SectionProps } from "./types";

export function AddressPathSection({ activeComponents, showCircuitView }: Readonly<SectionProps>) {
  return (
    <g>
      <text className="fill-muted-foreground text-[10px] font-medium">Address Path</text>

      {/* Address Bus Width Label */}
      <text x={0} y={12} className="fill-muted-foreground text-[7px]">
        Address Bus (10-bit)
      </text>

      <RegisterModule
        x={0}
        y={20}
        width={130}
        height={35}
        label="ADDR_REG"
        bits={10}
        isActive={activeComponents.includes("ADDRESS_REG")}
        showInternal={showCircuitView}
      />

      {/* Bit Range Labels */}
      <text x={0} y={60} className="fill-muted-foreground text-[7px]">
        [9:8] Bank | [7:4] Row | [3:0] Col
      </text>

      <MultiplexerModule
        x={0}
        y={70}
        width={130}
        height={40}
        label="ROW_MUX"
        inputs={["ADDR", "REF"]}
        isActive={activeComponents.includes("ROW_MUX")}
        showInternal={showCircuitView}
      />

      <RegisterModule
        x={0}
        y={120}
        width={130}
        height={35}
        label="ROW_LATCH"
        bits={4}
        isActive={activeComponents.includes("ROW_LATCH")}
        showInternal={showCircuitView}
      />
    </g>
  );
}
