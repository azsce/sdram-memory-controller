export function ZoneLabels() {
  return (
    <>
      <text x="120" y="40" className="fill-muted-foreground text-sm font-medium">
        ZONE A: CPU (Master)
      </text>
      <text x="420" y="40" className="fill-muted-foreground text-sm font-medium">
        ZONE B: Memory Controller
      </text>
      <text x="850" y="40" className="fill-muted-foreground text-sm font-medium">
        ZONE C: SDRAM
      </text>
    </>
  );
}
