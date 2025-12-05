"use client";

import { PIN_COLORS } from "./constants";

export function OutputPins() {
  return (
    <>
      <circle cx={180} cy={80} r={4} fill={PIN_COLORS.ADDRESS} />
      <circle cx={180} cy={120} r={4} fill={PIN_COLORS.CONTROL} />
      <circle cx={180} cy={160} r={4} fill={PIN_COLORS.DATA} />
    </>
  );
}
