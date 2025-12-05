import { create } from "zustand";
import type { SimulationState } from "@/src/lib/types";
import { initialState } from "./initial-state";
import { createActions, type SimulationActions } from "./actions";
import { createStateHandlers } from "./state-handlers";

export const useSimulationStore = create<SimulationState & SimulationActions>((set, get) => {
  const stateHandlers = createStateHandlers(set, get as () => SimulationState & SimulationActions);
  const actions = createActions(set, get);

  return {
    ...initialState,
    ...stateHandlers,
    ...actions,
  };
});
