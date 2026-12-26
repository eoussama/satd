import type { TNullable } from "@eoussama/core";

import type { TLayersTab } from "../../enums/layers-tab.enum.ts";



/**
 * @description
 * The state of the layers panel: which of its tabs it shows, the TextDraw being renamed in its list, what is searched for in the list
 * of each project, and the rows of the list the keyboard and Shift count from. None of it is the document's, and none of it is kept.
 */
export interface ILayersState {

  /**
   * @description
   * The tab the panel shows
   */
  tab: TLayersTab;

  /**
   * @description
   * The id of the TextDraw whose name is a field in the list, or null while none is being renamed
   */
  renaming: TNullable<string>;

  /**
   * @description
   * The id of the row a range is stretched from with Shift, or null when there is none
   */
  anchor: TNullable<string>;

  /**
   * @description
   * The id of the row the arrow keys move from, or null when there is none
   */
  active: TNullable<string>;

  /**
   * @description
   * What was selected when the keyboard went to the active row without picking it, or null when that row was picked
   */
  roamed: TNullable<ReadonlyArray<string>>;

  /**
   * @description
   * What is searched for in the list of each project, by the id of the project. One in whose list nothing is searched for is not in it.
   */
  searches: ReadonlyMap<string, string>;

  /**
   * @description
   * Whether the field of the search was asked for from elsewhere, and did not take the keys yet
   */
  sought: boolean;

  /**
   * @description
   * Show a tab of the panel
   *
   * @param tab - The tab to show
   */
  showTab: (tab: TLayersTab) => void;

  /**
   * @description
   * Turn the name of a TextDraw into a field in the list, or close the field. The list is shown to rename in.
   *
   * @param id - The id of the TextDraw to rename, or null when the renaming is over
   */
  rename: (id: TNullable<string>) => void;

  /**
   * @description
   * Search the list of a project, or show all of it again
   *
   * @param project - The id of the project
   * @param text - What is searched for, or nothing to show all of the list
   */
  search: (project: string, text: string) => void;

  /**
   * @description
   * Ask for the field of the search to be typed in, on the tab of the list
   */
  seek: () => void;

  /**
   * @description
   * Take note that the field of the search has the keys
   */
  answer: () => void;

  /**
   * @description
   * Take the rows the keyboard and Shift count from, after a pick in the list
   *
   * @param anchor - The id of the row a range is stretched from, or null
   * @param active - The id of the row the arrow keys move from, or null
   * @param roamed - What is selected, when the keyboard went to the active row without picking it, null unless given
   */
  track: (anchor: TNullable<string>, active: TNullable<string>, roamed?: TNullable<ReadonlyArray<string>>) => void;
}
