interface SenseAmpState {
  readonly isHiddenRefreshing: boolean;
  readonly includesSenseAmps: boolean;
  readonly senseAmpState: boolean;
}

export function getSenseAmpFillOpacity(state: SenseAmpState): number {
  if (state.isHiddenRefreshing) return 0.4;
  if (state.includesSenseAmps) return 0.3;
  if (state.senseAmpState) return 0.15;
  return 0.1;
}

const isSenseAmpActive = (state: SenseAmpState): boolean =>
  state.isHiddenRefreshing || state.includesSenseAmps || state.senseAmpState;

export function getSenseAmpFill(state: SenseAmpState): string {
  return isSenseAmpActive(state) ? "#8b5cf6" : "currentColor";
}

export function getSenseAmpStrokeColor(state: SenseAmpState): string {
  return getSenseAmpFill(state);
}

interface BufferTextState {
  readonly isHiddenRefreshing: boolean;
  readonly senseAmpState: boolean;
  readonly currentRefreshRow: number;
  readonly rowBufferData: number | null;
}

export function getSenseAmpBufferText(state: BufferTextState): string {
  if (state.isHiddenRefreshing) {
    return `REFRESHING ROW ${String(state.currentRefreshRow)}`;
  }
  if (state.senseAmpState) {
    return `ROW ${String(state.rowBufferData ?? "")} LATCHED`;
  }
  return "EMPTY (PRECHARGED)";
}

interface BufferTextClassState {
  readonly isHiddenRefreshing: boolean;
  readonly senseAmpState: boolean;
}

export function getSenseAmpBufferTextClass(state: BufferTextClassState): string {
  if (state.isHiddenRefreshing) return "fill-purple-300";
  if (state.senseAmpState) return "fill-purple-400";
  return "fill-muted-foreground";
}
