export function SignalLegend() {
  return (
    <g transform="translate(50, 550)">
      <text className="fill-muted-foreground text-xs font-medium">Signal Legend:</text>
      <g transform="translate(0, 15)">
        <rect x="0" y="0" width="12" height="12" rx="2" fill="#3b82f6" />
        <text x="18" y="10" className="fill-muted-foreground text-[10px]">
          Address
        </text>

        <rect x="80" y="0" width="12" height="12" rx="2" fill="#ef4444" />
        <text x="98" y="10" className="fill-muted-foreground text-[10px]">
          Control
        </text>

        <rect x="160" y="0" width="12" height="12" rx="2" fill="#22c55e" />
        <text x="178" y="10" className="fill-muted-foreground text-[10px]">
          Data
        </text>

        <rect x="240" y="0" width="12" height="12" rx="2" fill="#f97316" />
        <text x="258" y="10" className="fill-muted-foreground text-[10px]">
          Active
        </text>
      </g>
    </g>
  );
}
