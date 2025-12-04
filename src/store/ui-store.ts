import { create } from "zustand";
import type { UIState } from "@/src/lib/types";

const initialUIState: UIState = {
  theme: "dark",
  viewMode: "standard",
  showBottomPanel: true,
  bottomPanelHeight: 200,
  leftPanelCollapsed: false,
  leftPanelWidth: 280, // Default width
  zoomLevel: 100,
  panOffset: { x: 0, y: 0 },
  selectedComponent: null,
  highlightedSignal: null,
  transitionMode: "auto",
  bottomPanelTab: "waveform", // Default tab
  isCtrlPressed: false, // Ctrl key state
};

interface UIActions {
  setTheme: (theme: "light" | "dark") => void;
  toggleTheme: () => void;
  setViewMode: (mode: UIState["viewMode"]) => void;
  toggleBottomPanel: () => void;
  setBottomPanelHeight: (height: number) => void;
  toggleLeftPanel: () => void;
  setLeftPanelWidth: (width: number) => void; // Added
  setZoomLevel: (level: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  setPanOffset: (offset: { x: number; y: number }) => void;
  setSelectedComponent: (component: string | null) => void;
  setHighlightedSignal: (signal: string | null) => void;
  setTransitionMode: (mode: UIState["transitionMode"]) => void;
  setBottomPanelTab: (tab: UIState["bottomPanelTab"]) => void; // Added
  setIsCtrlPressed: (pressed: boolean) => void; // Added
}

export const useUIStore = create<UIState & UIActions>(set => ({
  ...initialUIState,

  setTheme: theme => {
    set({ theme });
  },

  toggleTheme: () => {
    set(state => ({
      theme: state.theme === "light" ? "dark" : "light",
    }));
  },

  setViewMode: viewMode => {
    set({ viewMode });
  },

  toggleBottomPanel: () => {
    set(state => ({
      showBottomPanel: !state.showBottomPanel,
    }));
  },

  setBottomPanelHeight: bottomPanelHeight => {
    set({ bottomPanelHeight: Math.max(100, Math.min(400, bottomPanelHeight)) });
  },

  toggleLeftPanel: () => {
    set(state => ({
      leftPanelCollapsed: !state.leftPanelCollapsed,
    }));
  },

  setLeftPanelWidth: leftPanelWidth => {
    set({ leftPanelWidth: Math.max(200, Math.min(500, leftPanelWidth)) });
  },

  setZoomLevel: zoomLevel => {
    set({ zoomLevel: Math.min(400, Math.max(25, zoomLevel)) });
  },

  zoomIn: () => {
    set(state => ({
      zoomLevel: Math.min(400, state.zoomLevel + 25),
    }));
  },

  zoomOut: () => {
    set(state => ({
      zoomLevel: Math.max(25, state.zoomLevel - 25),
    }));
  },

  resetZoom: () => {
    set({ zoomLevel: 100, panOffset: { x: 0, y: 0 } });
  },

  setPanOffset: panOffset => {
    set({ panOffset });
  },

  setSelectedComponent: selectedComponent => {
    set({ selectedComponent });
  },

  setHighlightedSignal: highlightedSignal => {
    set({ highlightedSignal });
  },

  setTransitionMode: transitionMode => {
    set({ transitionMode });
  },

  setBottomPanelTab: bottomPanelTab => {
    set({ bottomPanelTab });
  },

  setIsCtrlPressed: isCtrlPressed => {
    set({ isCtrlPressed });
  },
}));
