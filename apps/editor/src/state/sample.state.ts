import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { IColorGoal } from "../core/types/sample.type.ts";
import type { ISampleState } from "../core/types/state/sample-state.type.ts";

import { create } from "zustand";
import { EStageTool } from "../core/enums/stage-tool.enum.ts";
import { useDocumentStore } from "./document.state.ts";
import { useToolStore } from "./tool.state.ts";



/**
 * @description
 * State management store for the color picker while it is taken up. It starts with a color being taken for what is selected.
 */
export const useSampleStore = create<ISampleState>((set, get) => ({

  /**
   * @description
   * What a color is taken for, or null for what is selected
   */
  goal: null,

  /**
   * @description
   * Where a finger or a pen that is down points, or null while none is
   */
  finger: null,

  /**
   * @description
   * Take what a color is taken for
   *
   * @param goal - What it is for, or null for what is selected
   */
  aim(goal: TNullable<IColorGoal>): void {
    if (goal !== get().goal) {
      set({ goal });
    }
  },

  /**
   * @description
   * Take where a finger or a pen points
   *
   * @param finger - The place, or null once it is lifted
   */
  touch(finger: TNullable<IPoint>): void {
    if (finger !== get().finger) {
      set({ finger });
    }
  },
}));

// What a color was taken for is over once the tool is put down or another one is taken up. The one that zooms is taken up to see from nearer,
// and what a color is taken for waits for that. Once no tool is taken up what had the keys before has them again, unless something else has them by now.
useToolStore.subscribe(({ tool }, before) => {
  if (tool === before.tool || tool === EStageTool.COLOR) {
    return;
  }

  const { aim, goal, touch } = useSampleStore.getState();

  touch(null);

  if (tool === EStageTool.ZOOM) {
    return;
  }

  aim(null);

  if (tool === null && goal?.back?.isConnected === true && (document.activeElement === null || document.activeElement === document.body || document.activeElement.matches("[data-slot=canvas]"))) {
    goal.back.focus({ preventScroll: true });
  }
});

// A color of what was selected is not one of what is selected now.
useDocumentStore.subscribe(({ selection }, before) => {
  if (selection !== before.selection) {
    useSampleStore.getState().aim(null);
  }
});
