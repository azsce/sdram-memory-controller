// Clock frequency options (MHz)
export const CLOCK_FREQUENCIES = [
  { value: "100", label: "100 MHz" },
  { value: "133", label: "133 MHz" },
  { value: "166", label: "166 MHz" },
] as const;

// Speed multiplier options
export const SPEED_OPTIONS = [
  { value: "0.5", label: "0.5x" },
  { value: "1", label: "1x" },
  { value: "2", label: "2x" },
  { value: "5", label: "5x" },
  { value: "10", label: "10x" },
] as const;

// Burst length options
export const BURST_LENGTHS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "4", label: "4" },
  { value: "8", label: "8" },
] as const;

// CAS latency options
export const CAS_LATENCIES = [
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
] as const;
