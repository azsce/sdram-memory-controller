export const CONTROLLER_DIMENSIONS = {
  WIDTH: 300,
  HEIGHT: 400,
  BORDER_RADIUS: 8,
} as const;

export const SECTION_POSITIONS = {
  ADDRESS_PATH: { x: 10, y: 40 },
  CONTROL_LOGIC: { x: 150, y: 40 },
  REFRESH_STATUS: { x: 150, y: 130 },
  REFRESH_COUNTER: { x: 10, y: 130 },
  BLOCKING_INDICATOR: { x: 10, y: 188 },
  CONTROL_SIGNALS: { x: 10, y: 210 },
  DATA_PATH: { x: 10, y: 280 },
  DATA_FIFO: { x: 10, y: 345 },
} as const;

export const SIGNAL_COLORS = {
  RAS_N: "#ef4444",
  CAS_N: "#f97316",
  WE_N: "#eab308",
  CS_N: "#8b5cf6",
} as const;
