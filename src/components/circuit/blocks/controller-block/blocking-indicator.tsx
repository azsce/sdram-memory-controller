"use client";

interface BlockingIndicatorProps {
  readonly isBlocking: boolean;
}

export function BlockingIndicator({ isBlocking }: BlockingIndicatorProps) {
  if (!isBlocking) {
    return null;
  }

  return (
    <g>
      {/* Blocking indicator background with pulsing animation */}
      <rect x="0" y="0" width="280" height="20" rx="3" fill="#fef2f2" stroke="#fca5a5" strokeWidth="1">
        <animate attributeName="fill" values="#fef2f2;#fee2e2;#fef2f2" dur="1.5s" repeatCount="indefinite" />
      </rect>

      {/* Warning icon */}
      <g transform="translate(8, 4)">
        <path
          d="M6 1L11.196 10H0.804L6 1Z"
          fill="#dc2626"
          stroke="#dc2626"
          strokeWidth="0.5"
        />
        <text x="6" y="8" fontSize="6" fontWeight="bold" fill="white" textAnchor="middle" className="select-none">
          !
        </text>
      </g>

      {/* Blocking message */}
      <text x="24" y="14" fontSize="8" fontWeight="600" fill="#dc2626" className="select-none">
        REFRESH PRIORITY - OPERATIONS BLOCKED
      </text>

      {/* Pulsing indicator dot */}
      <circle cx="268" cy="10" r="4" fill="#dc2626">
        <animate attributeName="opacity" values="1;0.3;1" dur="0.8s" repeatCount="indefinite" />
      </circle>
    </g>
  );
}
