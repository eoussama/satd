import type { TNullable } from "@eoussama/core";

import type { TLayersTab } from "../../enums/layers-tab.enum.ts";



/**
 * @description
 * The state of the layers panel: which of its tabs it shows, the TextDraw being renamed in its list,
 * and the rows of the list the keyboard and Shift count from. None of it is the document's, and none of it is kept.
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
   * Take the rows the keyboard and Shift count from, after a pick in the list
   *
   * @param anchor - The id of the row a range is stretched from, or null
   * @param active - The id of the row the arrow keys move from, or null
   * @param roamed - What is selected, when the keyboard went to the active row without picking it, null unless given
   */
  track: (anchor: TNullable<string>, active: TNullable<string>, roamed?: TNullable<ReadonlyArray<string>>) => void;
}
