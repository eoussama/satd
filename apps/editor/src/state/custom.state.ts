import type { ICustomEntry, ICustomStatus } from "../core/types/custom.type.ts";
import type { ICustomState } from "../core/types/state/custom-state.type.ts";

import { create } from "zustand";



/**
 * @description
 * State management store for the custom models of the project being edited.
 * It starts with none, which is what a new project has.
 */
export const useCustomStore = create<ICustomState>((set, get) => ({

  /**
   * @description
   * The custom models, from the lowest number up
   */
  customs: [],

  /**
   * @description
   * How each stands in this browser, by its number
   */
  statuses: new Map(),

  /**
   * @description
   * Take the custom models of another project
   *
   * @param customs - The custom models
   */
  open(customs: ReadonlyArray<ICustomEntry>): void {
    set({ customs: customs.toSorted((first, second) => first.model - second.model), statuses: new Map() });
  },

  /**
   * @description
   * Take a custom model in, in place of the one the project has under its number if there is one
   *
   * @param custom - The custom model
   */
  put(custom: ICustomEntry): void {
    const { customs, statuses } = get();
    const others = new Map(statuses);

    others.delete(custom.model);
    set({ customs: [...customs.filter(other => other.model !== custom.model), custom].sort((first, second) => first.model - second.model), statuses: others });
  },

  /**
   * @description
   * Let go of a custom model
   *
   * @param model - Its number
   */
  remove(model: number): void {
    const { customs, statuses } = get();
    const others = new Map(statuses);

    others.delete(model);
    set({ customs: customs.filter(custom => custom.model !== model), statuses: others });
  },

  /**
   * @description
   * Take how the custom models stand in this browser. What is said of one the project no longer has is left out.
   *
   * @param statuses - How each stands
   */
  settle(statuses: ReadonlyArray<ICustomStatus>): void {
    const models = new Set(get().customs.map(custom => custom.model));

    set({ statuses: new Map(statuses.filter(status => models.has(status.model)).map(status => [status.model, status])) });
  },
}));
