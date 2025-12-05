import type React from "react";
import { useEffect, useRef, useCallback } from "react";
import { useUIStore } from "@/src/store/ui-store";

export const useResizeHandlers = () => {
  const { setLeftPanelWidth, setBottomPanelHeight } = useUIStore();
  const isResizingLeft = useRef(false);
  const isResizingBottom = useRef(false);

  const handleLeftResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizingLeft.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }, []);

  const handleBottomResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isResizingBottom.current = true;
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizingLeft.current) {
        setLeftPanelWidth(e.clientX);
      }
      if (isResizingBottom.current) {
        const newHeight = window.innerHeight - e.clientY - 48;
        setBottomPanelHeight(newHeight);
      }
    };

    const handleMouseUp = () => {
      isResizingLeft.current = false;
      isResizingBottom.current = false;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [setLeftPanelWidth, setBottomPanelHeight]);

  return { handleLeftResizeStart, handleBottomResizeStart };
};
