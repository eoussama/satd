import type { TNullable } from "@eoussama/core";

import type { IBackdropPicture } from "../core/types/background.type.ts";
import type { IPictureState } from "../core/types/state/picture-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the picture the project being edited is laid over.
 * It starts with none.
 */
export const usePictureStore = create<IPictureState>((set, get) => ({

  /**
   * @description
   * The picture, or null while the project has none
   */
  picture: null,

  /**
   * @description
   * Take the picture the project is laid over from now on
   *
   * @param picture - The picture, or null
   */
  show(picture: TNullable<IBackdropPicture>): void {
    if (picture !== get().picture) {
      set({ picture });
    }
  },
}));
