"use client";
import { RegisterModule } from "@/src/components/circuit/modules/register-module";
import { MultiplexerModule } from "@/src/components/circuit/modules/multiplexer-module";
import type { SectionProps } from "./types";

export function AddressPathSection({ activeComponents, showCircuitView }: Readonly<SectionProps>) {
  return (
    <g>
      <text className="fill-muted-foreground text-[10px] font-medium">Address Path</text>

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
  );
}
