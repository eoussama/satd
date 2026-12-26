import type { IHudImage } from "../core/types/hud.type.ts";
import type { IHudState } from "../core/types/state/hud-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the pictures of what the game and SA-MP show over the screen.
 * It starts with none. What shows is a setting, and trackHud keeps these the pictures of it.
 */
export const useHudStore = create<IHudState>((set, get) => ({

  /**
   * @description
   * The pictures of the parts that show, in the order they are drawn
   */
  images: [],

  /**
   * @description
   * Take the pictures that show from now on
   *
   * @param images - The pictures
   */
  show(images: ReadonlyArray<IHudImage>): void {
    const { images: before } = get();

    if (images.length !== before.length || images.some((image, index) => image !== before[index])) {
      set({ images });
    }
  },
}));
