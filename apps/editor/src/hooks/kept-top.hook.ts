import type { TNullable } from "@eoussama/core";
import type { RefCallback, RefObject } from "react";

import { useCallback } from "react";
import { useHalvesStore } from "../state/halves.state.ts";



/**
 * @description
 * Have something in a half of the side panel scrolled to where it was once the half or the panel is opened again.
 * What a half holds is taken away as it collapses, and where that was scrolled to with it.
 *
 * @param name - What tells it from the others that scroll
 * @param ref - The ref whoever uses the hook has for it
 * @returns The ref to put on it, which sets the other one
 */
export function useKeptTop<T extends HTMLElement>(name: string, ref: RefObject<TNullable<T>>): RefCallback<T> {
  return useCallback((scroller: T) => {
    ref.current = scroller;
    scroller.scrollTop = useHalvesStore.getState().tops.get(name) ?? 0;

    // It is still in the page here, with all it holds.
    return () => {
      useHalvesStore.getState().leave(name, scroller.scrollTop);
      ref.current = null;
    };
  }, [name, ref]);
}
