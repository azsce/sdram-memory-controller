"use client";

const FIFO_SLOTS = [0, 1, 2, 3] as const;
const SLOT_WIDTH = 68;
const BOX_WIDTH = 60;
const BOX_HEIGHT = 28;

export function DataFifoVisualization() {
  return (
    <g>
      <text className="fill-muted-foreground text-[10px] font-medium">Read FIFO</text>
      <g transform="translate(0, 12)">
        {FIFO_SLOTS.map(i => (
          <rect
            key={i}
            x={i * SLOT_WIDTH}
            y={0}
            width={BOX_WIDTH}
            height={BOX_HEIGHT}
            rx={3}
            fill="currentColor"
            fillOpacity={0.1}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
        ))}
        {FIFO_SLOTS.map(i => (
          <text
            key={i}
            x={i * SLOT_WIDTH + 30}
            y={18}
            textAnchor="middle"
            className="text-[9px] font-mono fill-muted-foreground"
          >
            Word {i}
          </text>
        ))}
      </g>
    </g>
  );
}
