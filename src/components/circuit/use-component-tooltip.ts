import type React from "react";
import { useState, useEffect, useRef } from "react";
import { useUIStore } from "@/src/store/ui-store";

export function useComponentTooltip() {
  const { isCtrlPressed } = useUIStore();
  const [tooltip, setTooltip] = useState<{ componentId: string; x: number; y: number } | null>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = (componentId: string, e: React.MouseEvent) => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);

    hoverTimeoutRef.current = setTimeout(() => {
      setTooltip({ componentId, x: e.clientX, y: e.clientY });
    }, 3000); // 3 second hover
  };

  const handleMouseLeave = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
  };

  const handleClick = (componentId: string, e: React.MouseEvent) => {
    if (isCtrlPressed) {
      e.preventDefault();
      e.stopPropagation();
      setTooltip({ componentId, x: e.clientX, y: e.clientY });
    }
  };

  const closeTooltip = () => {
    setTooltip(null);
  };

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  return { tooltip, handleMouseEnter, handleMouseLeave, handleClick, closeTooltip, isCtrlPressed };
}
