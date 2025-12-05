export const SIGNAL_COLORS = {
  CLK: "#22c55e",
  RAS_N: "#ef4444",
  CAS_N: "#f97316",
  WE_N: "#eab308",
  CS_N: "#8b5cf6",
  ADDR: "#3b82f6",
  DATA: "#06b6d4",
  READY: "#10b981",
  BUSY: "#f43f5e",
} as const;

export const READ_STEPS = [
  { step: "REQ_GEN", label: "ReqGen" },
  { step: "ADDR_LATCH", label: "AddrLatch" },
  { step: "ROW_MUX", label: "RowMux" },
  { step: "RAS_ASSERT", label: "RAS" },
  { step: "CELL_ACCESS", label: "CellAcc" },
  { step: "SENSE_AMP", label: "SenseAmp" },
  { step: "COL_LOAD", label: "ColLoad" },
  { step: "CAS_ASSERT", label: "CAS" },
  { step: "DATA_LATCH", label: "DataLatch" },
  { step: "BUS_DRIVE", label: "BusDrive" },
] as const;

export const WRITE_STEPS = [
  { step: "REQ_GEN", label: "ReqGen" },
  { step: "DATA_LATCH", label: "DataLatch" },
  { step: "RAS_ASSERT", label: "RAS" },
  { step: "WE_ASSERT", label: "WE" },
  { step: "COL_GATE", label: "ColGate" },
  { step: "OVERWRITE", label: "Overwrite" },
  { step: "CELL_CHARGE", label: "CellChrg" },
] as const;
