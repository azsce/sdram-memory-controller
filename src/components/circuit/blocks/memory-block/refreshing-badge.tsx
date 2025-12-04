"use client";

import { memo, useMemo } from "react";

interface RefreshingBadgeProps {
  readonly isVisible: boolean;
}

const RefreshingBadgeComponent = ({ isVisible }: RefreshingBadgeProps) => {
  const badge = useMemo(
    () => <rect x={0} y={0} width={70} height={20} rx={4} fill="#8b5cf6" fillOpacity={0.3} stroke="#8b5cf6" />,
    []
  );

  const text = useMemo(
    () => (
      <text x={35} y={14} textAnchor="middle" className="fill-purple-400 text-[9px] font-medium">
        REFRESHING
      </text>
    ),
    []
  );

  if (!isVisible) return null;

  return (
    <g transform="translate(320, 10)">
      {badge}
      {text}
    </g>
  );
};

export const RefreshingBadge = memo(RefreshingBadgeComponent);
