import type { TNullable } from "@eoussama/core";

import type { IClosedTab, ITab } from "../tab.type.ts";



/**
 * @description
 * The state of the tabs: the projects that are open in this window, and those that were closed.
 * Which one is on is in the project store, whose id it is.
 */
export interface ITabsState {

  /**
   * @description
   * The projects that are open, from the first tab to the last. The one that is on is among them, and there is always one.
   */
  tabs: ReadonlyArray<ITab>;

  /**
   * @description
   * The tabs that were closed and can be opened again, the one closed last at the end
   */
  closed: ReadonlyArray<IClosedTab>;

  /**
   * @description
   * The id of the project that is being read to be gone to, or null while none is
   */
  going: TNullable<string>;

  /**
   * @description
   * Whether the name of the project that is on is a field in the strip of tabs
   */
  renaming: boolean;

  /**
   * @description
   * Take the tabs there are from now on
   *
   * @param tabs - The tabs, from the first to the last
   */
  arrange: (tabs: ReadonlyArray<ITab>) => void;

  /**
   * @description
   * Take something else of a tab. One that is not there is left alone.
   *
   * @param id - The id of its project
   * @param change - What of it changes
   */
  change: (id: string, change: Partial<Omit<ITab, "id">>) => void;

  /**
   * @description
   * Take the tabs that can be opened again from now on. Only the last few are.
   *
   * @param closed - The tabs, the one closed last at the end
   */
  shelve: (closed: ReadonlyArray<IClosedTab>) => void;

  /**
   * @description
   * Take which project is being read to be gone to
   *
   * @param id - Its id, or null once none is
   */
  go: (id: TNullable<string>) => void;

  /**
   * @description
   * Turn the name of the project that is on into a field in the strip of tabs, or close the field
   *
   * @param renaming - Whether it is a field from now on
   */
  rename: (renaming: boolean) => void;
}
