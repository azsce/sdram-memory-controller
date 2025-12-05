import type { ReadLifecycleStep, WriteLifecycleStep } from "@/src/lib/types";

export const READ_LIFECYCLE: { step: ReadLifecycleStep; label: string; code: string; component: string }[] = [
  { step: "REQ_GEN", label: "Request Gen", code: "REQ", component: "CPU" },
  { step: "ADDR_LATCH", label: "Addr Latch", code: "LAT", component: "ADDR_REG" },
  { step: "ROW_MUX", label: "Row Mux", code: "MUX", component: "ROW_MUX" },
  { step: "RAS_ASSERT", label: "RAS Assert", code: "RAS", component: "ROW_DEC" },
  { step: "CELL_ACCESS", label: "Cell Access", code: "CEL", component: "MEM_ARR" },
  { step: "SENSE_AMP", label: "Sense Amp", code: "AMP", component: "SENSE" },
  { step: "COL_LOAD", label: "Col Load", code: "COL", component: "COL_CNT" },
  { step: "CAS_ASSERT", label: "CAS Assert", code: "CAS", component: "COL_DEC" },
  { step: "DATA_LATCH", label: "Data Latch", code: "DAT", component: "DOUT_REG" },
  { step: "BUS_DRIVE", label: "Bus Drive", code: "BUS", component: "CPU" },
];

export const WRITE_LIFECYCLE: { step: WriteLifecycleStep; label: string; code: string; component: string }[] = [
  { step: "REQ_GEN", label: "Request Gen", code: "REQ", component: "CPU" },
  { step: "DATA_LATCH", label: "Data Latch", code: "LAT", component: "DIN_REG" },
  { step: "RAS_ASSERT", label: "RAS Assert", code: "RAS", component: "ROW_DEC" },
  { step: "WE_ASSERT", label: "WE Assert", code: "WE", component: "FSM" },
  { step: "COL_GATE", label: "Col Gate", code: "COL", component: "COL_DEC" },
  { step: "OVERWRITE", label: "Overwrite", code: "OVR", component: "SENSE" },
  { step: "CELL_CHARGE", label: "Cell Charge", code: "CHG", component: "MEM_ARR" },
];

export const HIDDEN_REFRESH_LIFECYCLE = [
  { step: "CAS_HOLD", label: "CAS Hold Low", code: "CAS", component: "CTRL" },
  { step: "RAS_CYCLE", label: "RAS Cycle", code: "RAS", component: "ROW_DEC" },
  { step: "ROW_REFRESH", label: "Row Refresh", code: "REF", component: "SENSE" },
  { step: "RAS_HIGH", label: "RAS High", code: "RHI", component: "CTRL" },
  { step: "NEXT_ROW", label: "Next Row", code: "NXT", component: "REF_CNT" },
];
