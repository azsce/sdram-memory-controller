"use client";

import { Cpu } from "lucide-react";

export function LogoSection() {
  return (
    <div className="flex items-center gap-2">
      <Cpu className="w-6 h-6 text-primary" />
      <span className="font-bold text-lg">SDRAM-Sim</span>
    </div>
  );
}
