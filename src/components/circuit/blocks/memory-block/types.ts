import type React from "react";

export interface MemoryBlockProps {
  readonly x: number;
  readonly y: number;
  readonly isActive: boolean;
  readonly activeComponents: string[];
  readonly showCircuitView: boolean;
  readonly onComponentHover?: (componentId: string, e: React.MouseEvent) => void;
  readonly onComponentLeave?: () => void;
  readonly onComponentClick?: (componentId: string, e: React.MouseEvent) => void;
  readonly isCtrlPressed?: boolean;
}

export interface CellRenderProps {
  readonly cell: { charged: boolean };
  readonly rowIdx: number;
  readonly colIdx: number;
  readonly activeRow: number;
  readonly activeCol: number;
  readonly isHiddenRefreshing: boolean;
  readonly currentRefreshRow: number;
  readonly showCircuitView: boolean;
  /** Whether any refresh (not just hidden) is in progress in this bank */
  readonly isRefreshingThisBank?: boolean;
}
