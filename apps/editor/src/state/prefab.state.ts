import type { IKnownPrefab } from "../core/types/prefab.type.ts";
import type { IPrefabState } from "../core/types/state/prefab-state.type.ts";

import { create } from "zustand";
import { withMembers } from "../core/utils/set.ts";



/**
 * @description
 * State management store for the prefabs of this browser. It starts with none, and is filled with what the browser keeps.
 */
export const usePrefabStore = create<IPrefabState>((set, get) => ({

  /**
   * @description
   * The prefabs, by their names
   */
  prefabs: [],

  /**
   * @description
   * The ids of those nobody can read
   */
  unread: new Set<string>(),

  /**
   * @description
   * Take in a prefab as the browser keeps it now
   *
   * @param prefab - The prefab
   */
  put(prefab: IKnownPrefab): void {
    const { prefabs, unread } = get();
    const others = prefabs.filter(({ id }) => id !== prefab.id);

    set({
      prefabs: [...others, prefab].toSorted((first, second) => first.document.name.localeCompare(second.document.name) || first.id.localeCompare(second.id)),
      unread: withMembers(unread, [prefab.id], false),
    });
  },

  /**
   * @description
   * Take note that a prefab the browser keeps cannot be read
   *
   * @param id - Its id
   */
  fail(id: string): void {
    const { prefabs, unread } = get();

    set({ prefabs: prefabs.filter(prefab => prefab.id !== id), unread: withMembers(unread, [id], true) });
  },

  /**
   * @description
   * Forget a prefab the browser no longer keeps
   *
   * @param id - Its id
   */
  forget(id: string): void {
    const { prefabs, unread } = get();

    if (unread.has(id) || prefabs.some(prefab => prefab.id === id)) {
      set({ prefabs: prefabs.filter(prefab => prefab.id !== id), unread: withMembers(unread, [id], false) });
    }
  },
}));
