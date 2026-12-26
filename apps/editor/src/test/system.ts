import { vi } from "vitest";

import { LIGHT_QUERY } from "../core/consts/look.const.ts";



/**
 * @description
 * A system that is light or dark, as a browser tells of it
 */
export interface ITestSystem {

  /**
   * @description
   * Turn the system light or dark
   *
   * @param isLight - Whether it is light from now on
   */
  readonly turn: (isLight: boolean) => void;

  /**
   * @description
   * Count what listens for the system to change
   *
   * @returns How many listeners there are
   */
  readonly countListeners: () => number;
}

/**
 * @description
 * Have the browser of the test tell of a system that is light or dark, in place of the one the tests run on.
 * Whoever calls it restores what was there with vi.unstubAllGlobals.
 *
 * @param isLight - Whether the system is light to begin with
 * @returns The system
 */
export function giveSystem(isLight: boolean): ITestSystem {
  const listeners = new Set<() => void>();
  const query = {
    matches: isLight,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };

  vi.stubGlobal("matchMedia", (media: string) => media === LIGHT_QUERY ? query : { ...query, matches: false });

  return {
    turn: (isLightNow) => {
      query.matches = isLightNow;
      listeners.forEach(listener => listener());
    },
    countListeners: () => listeners.size,
  };
}
