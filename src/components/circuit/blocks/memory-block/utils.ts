export function getSenseAmpFillOpacity(
  isHiddenRefreshing: boolean,
  includesSenseAmps: boolean,
  senseAmpState: boolean
): number {
  if (isHiddenRefreshing) return 0.4;
  if (includesSenseAmps) return 0.3;
  if (senseAmpState) return 0.15;
  return 0.1;
}

export function getSenseAmpFill(
  isHiddenRefreshing: boolean,
  includesSenseAmps: boolean,
  senseAmpState: boolean
): string {
  if (isHiddenRefreshing || includesSenseAmps || senseAmpState) {
    return "#8b5cf6";
  }
  return "currentColor";
}

export function getSenseAmpStrokeColor(
  isHiddenRefreshing: boolean,
  includesSenseAmps: boolean,
  senseAmpState: boolean
): string {
  return getSenseAmpFill(isHiddenRefreshing, includesSenseAmps, senseAmpState);
}

export function getSenseAmpBufferText(
  isHiddenRefreshing: boolean,
  senseAmpState: boolean,
  currentRefreshRow: number,
  rowBufferData: number | null
): string {
  if (isHiddenRefreshing) {
    return `REFRESHING ROW ${String(currentRefreshRow)}`;
  }
  if (senseAmpState) {
    return `ROW ${String(rowBufferData ?? "")} LATCHED`;
  }
  return "EMPTY (PRECHARGED)";
}

export function getSenseAmpBufferTextClass(isHiddenRefreshing: boolean, senseAmpState: boolean): string {
  if (isHiddenRefreshing) return "fill-purple-300";
  if (senseAmpState) return "fill-purple-400";
  return "fill-muted-foreground";
}
