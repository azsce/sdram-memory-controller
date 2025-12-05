"use client";

import type { DecomposedAddress } from "@/src/lib/types";

interface AddressDataDisplayProps {
  readonly currentAddress: DecomposedAddress;
  readonly dataInputRegister: number;
  readonly dataOutputRegister: number;
}

export function AddressDataDisplay({
  currentAddress,
  dataInputRegister,
  dataOutputRegister,
}: Readonly<AddressDataDisplayProps>) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-mono bg-muted/30 px-2 py-1 rounded">
      <span className="text-blue-400">
        ADDR:0x{currentAddress.fullAddress.toString(16).padStart(8, "0").toUpperCase()}
      </span>
      <span className="text-muted-foreground">
        B{currentAddress.bank}/R{currentAddress.row}/C{currentAddress.column}
      </span>
      <span className="text-muted-foreground">|</span>
      <span className="text-green-400">IN:0x{dataInputRegister.toString(16).padStart(2, "0").toUpperCase()}</span>
      <span className="text-orange-400">OUT:0x{dataOutputRegister.toString(16).padStart(2, "0").toUpperCase()}</span>
    </div>
  );
}
