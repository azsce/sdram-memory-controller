"use client";

interface HiddenRefreshInfoProps {
  readonly totalRowsToRefresh: number;
  readonly tick: number;
  readonly nextRefreshTick: number;
  readonly refreshCounter: number;
  readonly onTotalRowsChange: (rows: number) => void;
}

export function HiddenRefreshInfo({
  totalRowsToRefresh,
  tick,
  nextRefreshTick,
  refreshCounter,
  onTotalRowsChange,
}: Readonly<HiddenRefreshInfoProps>) {
  return (
    <>
      <div className="flex items-center justify-between text-[10px]">
        <span className="text-muted-foreground">Burst Rows:</span>
        <div className="flex items-center gap-1">
          <input
            type="range"
            min="1"
            max="32"
            value={totalRowsToRefresh}
            onChange={e => {
              onTotalRowsChange(Number(e.target.value));
            }}
            className="w-16 h-1 bg-muted rounded-lg appearance-none cursor-pointer"
          />
          <span className="font-mono w-4 text-right">{totalRowsToRefresh}</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px]">
        <span className="text-muted-foreground">Next Refresh:</span>
        <span className="font-mono">
          {tick >= nextRefreshTick ? (
            <span className="text-orange-400">PENDING</span>
          ) : (
            `T+${(nextRefreshTick - tick).toString()}`
          )}
        </span>
      </div>

      <div className="flex items-center justify-between text-[10px]">
        <span className="text-muted-foreground">Refreshed:</span>
        <span className="font-mono">{refreshCounter.toString()} cycles</span>
      </div>
    </>
  );
}
