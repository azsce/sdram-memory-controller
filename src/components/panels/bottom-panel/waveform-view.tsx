import type { WaveformSample } from "@/src/lib/types";
import { generateWaveformPath, getSignalColor } from "./utils";

interface WaveformViewProps {
  readonly visibleSamples: WaveformSample[];
  readonly signals: readonly string[];
  readonly sampleWidth: number;
  readonly signalHeight: number;
}

export function WaveformView({ visibleSamples, signals, sampleWidth, signalHeight }: WaveformViewProps) {
  return (
    <div className="flex-1 flex overflow-hidden">
      <div className="w-14 border-r border-border flex flex-col">
        {signals.map(signal => (
          <div
            key={signal}
            className="flex items-center justify-end px-1 border-b border-border/50"
            style={{ height: signalHeight }}
          >
            <span className="text-[9px] font-mono" style={{ color: getSignalColor(signal) }}>
              {signal}
            </span>
          </div>
        ))}
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <svg
          width={Math.max(visibleSamples.length * sampleWidth, 800)}
          height={signals.length * signalHeight}
          className="bg-background"
        >
          {signals.map((signal, signalIndex) => {
            const y = signalIndex * signalHeight;

            return (
              <g key={signal}>
                <line
                  x1={0}
                  y1={y + signalHeight}
                  x2={visibleSamples.length * sampleWidth}
                  y2={y + signalHeight}
                  stroke="currentColor"
                  strokeOpacity={0.1}
                />
                <path
                  d={generateWaveformPath(visibleSamples, signal, { y, signalHeight, sampleWidth })}
                  fill="none"
                  stroke={getSignalColor(signal)}
                  strokeWidth={1.5}
                />
              </g>
            );
          })}
          <line
            x1={visibleSamples.length * sampleWidth - 2}
            y1={0}
            x2={visibleSamples.length * sampleWidth - 2}
            y2={signals.length * signalHeight}
            stroke="#ffffff"
            strokeWidth={1}
            strokeDasharray="4 2"
            opacity={0.5}
          />
        </svg>
      </div>
    </div>
  );
}
