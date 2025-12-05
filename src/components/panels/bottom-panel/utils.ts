import type { WaveformSample, FSMState } from "@/src/lib/types";
import { SIGNAL_COLORS } from "./constants";

export function isSignalHigh(value: number | string): boolean {
  return value === 1 || value === "Z";
}

export function getHighYPosition(y: number): number {
  return y + 3;
}

export function getLowYPosition(y: number, signalHeight: number): number {
  return y + signalHeight - 3;
}

export function generateWaveformPath(
  samples: WaveformSample[],
  signal: string,
  config: { y: number; signalHeight: number; sampleWidth: number }
): string {
  return samples
    .map((sample, i) => {
      const value = sample[signal as keyof typeof sample];
      const isHigh = isSignalHigh(value);
      const yPos = isHigh ? getHighYPosition(config.y) : getLowYPosition(config.y, config.signalHeight);
      const x = i * config.sampleWidth;

      if (i === 0) return `M ${String(x)} ${String(yPos)}`;

      const prevValue = samples[i - 1][signal as keyof (typeof samples)[0]];
      const prevIsHigh = isSignalHigh(prevValue);
      const prevYPos = prevIsHigh ? getHighYPosition(config.y) : getLowYPosition(config.y, config.signalHeight);

      if (prevYPos !== yPos) return `L ${String(x)} ${String(prevYPos)} L ${String(x)} ${String(yPos)}`;
      return `L ${String(x)} ${String(yPos)}`;
    })
    .join(" ");
}

export function isActiveFsmState(fsmState: FSMState): boolean {
  return fsmState === "ACTIVE" || fsmState === "PRECHARGE" || fsmState === "REFRESH";
}

export function getFsmStateClass(fsmState: FSMState): string {
  if (fsmState === "IDLE") return "bg-secondary";
  if (fsmState === "READ") return "bg-blue-500/20 text-blue-500";
  if (fsmState === "WRITE") return "bg-orange-500/20 text-orange-500";
  if (isActiveFsmState(fsmState)) return "bg-green-500/20 text-green-500";
  return "";
}

export function getStepClass(isCompleted: boolean, isCurrent: boolean): string {
  if (isCurrent) return "bg-primary/20 border-primary text-primary";
  if (isCompleted) return "bg-muted/50 border-muted-foreground/30 text-muted-foreground";
  return "border-border/50 text-muted-foreground/50";
}

export function getStepIndicatorClass(isCompleted: boolean, isCurrent: boolean): string {
  if (isCurrent) return "bg-primary text-primary-foreground animate-pulse";
  if (isCompleted) return "bg-green-500/30 text-green-500";
  return "bg-muted";
}

export function getSignalColor(signal: string): string {
  if (signal in SIGNAL_COLORS) {
    return SIGNAL_COLORS[signal as keyof typeof SIGNAL_COLORS];
  }
  return "#ffffff";
}
