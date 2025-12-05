"use client";
import { CONTROLLER_DIMENSIONS } from "./constants";

interface ControllerBlockHeaderProps {
  readonly isActive: boolean;
}

export function ControllerBlockHeader({ isActive }: ControllerBlockHeaderProps) {
  return (
    <>
      <rect
        x={0}
        y={0}
        width={CONTROLLER_DIMENSIONS.WIDTH}
        height={CONTROLLER_DIMENSIONS.HEIGHT}
        rx={CONTROLLER_DIMENSIONS.BORDER_RADIUS}
        fill="url(#controllerGradient)"
        stroke={isActive ? "#22c55e" : "currentColor"}
        strokeWidth={isActive ? 2 : 1}
        className="transition-all duration-300"
        filter={isActive ? "url(#glow)" : undefined}
      />
      <text x={150} y={25} textAnchor="middle" className="fill-foreground text-sm font-bold">
        Memory Controller
      </text>
    </>
  );
}
