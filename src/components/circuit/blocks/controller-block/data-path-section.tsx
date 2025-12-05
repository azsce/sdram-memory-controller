"use client";
import { RegisterModule } from "@/src/components/circuit/modules/register-module";
import type { SectionProps } from "./types";

export function DataPathSection({ activeComponents, showCircuitView }: Readonly<SectionProps>) {
  return (
    <g>
      <text className="fill-muted-foreground text-[10px] font-medium">Data Path</text>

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
  );
}
