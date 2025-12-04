import type { ComponentInfo } from "@/src/lib/types";

export const COMPONENT_INFO: Record<string, Omit<ComponentInfo, "state">> = {
  CPU: {
    id: "CPU",
    name: "CPU / Memory Controller Interface",
    functionality:
      "Generates memory access requests (read/write), provides address and data buses, and receives acknowledgments from the memory controller.",
  },
  CONTROLLER: {
    id: "CONTROLLER",
    name: "SDRAM Memory Controller",
    functionality:
      "Manages FSM states, generates control signals (RAS, CAS, WE, CS), handles timing delays, and coordinates data transfers between CPU and SDRAM.",
  },
  MEMORY: {
    id: "MEMORY",
    name: "SDRAM Memory Array",
    functionality:
      "Contains memory cell matrix organized in banks/rows/columns. Stores data in capacitors accessed via row and column decoders.",
  },
  ROW_DECODER: {
    id: "ROW_DECODER",
    name: "Row Decoder (12→4096)",
    functionality:
      "Decodes 12-bit row address to select one of 4096 word lines, activating an entire row of memory cells.",
  },
  COLUMN_DECODER: {
    id: "COLUMN_DECODER",
    name: "Column Decoder (10→1024)",
    functionality:
      "Decodes 10-bit column address to select specific columns from the sense amplifier output for read/write operations.",
  },
  SENSE_AMPS: {
    id: "SENSE_AMPS",
    name: "Sense Amplifiers (Row Buffer)",
    functionality:
      "Detects and amplifies small voltage differences on bit lines. Acts as row buffer, caching the entire activated row for faster column access.",
  },
  REFRESH_COUNTER: {
    id: "REFRESH_COUNTER",
    name: "Refresh Counter",
    functionality:
      "Tracks refresh timing and row addresses. Ensures all rows are periodically refreshed to prevent data loss from capacitor discharge.",
  },
  FSM: {
    id: "FSM",
    name: "Finite State Machine",
    functionality:
      "Core control logic transitioning between IDLE, PRECHARGE, ACTIVE, READ, WRITE, and REFRESH states based on commands and timing.",
  },
  DATA_INPUT_REG: {
    id: "DATA_INPUT_REG",
    name: "Data Input Register",
    functionality:
      "Latches write data from CPU data bus, holding it stable during the write operation to memory cells.",
  },
  DATA_OUTPUT_REG: {
    id: "DATA_OUTPUT_REG",
    name: "Data Output Register",
    functionality: "Latches read data from sense amplifiers, driving it onto the CPU data bus during read operations.",
  },
  ADDRESS_REG: {
    id: "ADDRESS_REG",
    name: "Address Register",
    functionality:
      "Captures and holds the full address from CPU, separating it into bank, row, and column components for the decoders.",
  },
};
