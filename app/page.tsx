"use client";

import dynamic from "next/dynamic";

const SDRAMSimulator = dynamic(
  () => import("@/src/components/sdram-simulator").then(mod => ({ default: mod.SDRAMSimulator })),
  { ssr: false }
);

export default function Page() {
  return <SDRAMSimulator />;
}
