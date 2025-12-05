export function SvgDefs() {
  return (
    <defs>
      {/* Gradients for components */}
      <linearGradient id="cpuGradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.05" />
      </linearGradient>
      <linearGradient id="controllerGradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#22c55e" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#22c55e" stopOpacity="0.05" />
      </linearGradient>
      <linearGradient id="memoryGradient" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#f97316" stopOpacity="0.2" />
        <stop offset="100%" stopColor="#f97316" stopOpacity="0.05" />
      </linearGradient>

      {/* Glow filter for active components */}
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="3" result="coloredBlur" />
        <feMerge>
          <feMergeNode in="coloredBlur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* Arrow marker */}
      <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
        <polygon points="0 0, 10 3.5, 0 7" fill="currentColor" className="text-muted-foreground" />
      </marker>

      <marker id="arrowhead-active" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
        <polygon points="0 0, 10 3.5, 0 7" fill="#22c55e" />
      </marker>
    </defs>
  );
}
