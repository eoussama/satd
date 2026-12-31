import type { TNullable } from "@eoussama/core";

import type { TLayersTab } from "../../enums/layers-tab.enum.ts";
import type { ILayerListPlace } from "../layer.type.ts";



/**
 * @description
 * The state of the layers panel: which of its tabs it shows, the TextDraw or the group being renamed in its list, what is searched for in the list
 * of each project and which of its groups are open there, and the rows of the list the keyboard and Shift count from.
 * None of it is the document's, and none of it is kept: a project that is opened again has all its groups closed.
 */
export interface ILayersState {

  /**
   * @description
   * The tab the panel shows
   */
  tab: TLayersTab;

  /**
   * @description
   * The key of the row whose name is a field in the list, or null while none is being renamed
   */
  renaming: TNullable<string>;

  /**
   * @description
   * The key of the row a range is stretched from with Shift, or null when there is none. That of a TextDraw is its id.
   */
  anchor: TNullable<string>;

  /**
   * @description
   * The key of the row the arrow keys move from, or null when there is none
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
   * The ids of the groups that are open in the list of each project, by the id of the project. Every other is closed.
   */
  opened: ReadonlyMap<string, ReadonlySet<string>>;

  /**
   * @description
   * The ids of the groups that were closed while something in them was found, which opens them. Something else that is searched for opens them again.
   */
  shut: ReadonlySet<string>;

  /**
   * @description
   * Where the list of each project was left as it was last taken away, by the id of the project
   */
  places: ReadonlyMap<string, ILayerListPlace>;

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
   * Turn the name of a TextDraw or of a group into a field in the list, or close the field. The list is shown to rename in.
   *
   * @param key - The key of its row, or null when the renaming is over
   */
  rename: (key: TNullable<string>) => void;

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
   * Open groups in the list of a project, or close them
   *
   * @param project - The id of the project
   * @param groups - The ids of the groups
   * @param isOpen - Whether they are to be open
   */
  setOpen: (project: string, groups: ReadonlyArray<string>, isOpen: boolean) => void;

  /**
   * @description
   * Close a group that is open for what is found in it, or open it again
   *
   * @param group - The id of the group
   * @param isShut - Whether it is to be closed
   */
  setShut: (group: string, isShut: boolean) => void;

  /**
   * @description
   * Take note of where the list of a project is left
   *
   * @param project - The id of the project
   * @param place - Where it is scrolled to
   */
  leave: (project: string, place: ILayerListPlace) => void;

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
   * @param anchor - The key of the row a range is stretched from, or null
   * @param active - The key of the row the arrow keys move from, or null
   * @param roamed - What is selected, when the keyboard went to the active row without picking it, null unless given
   */
  track: (anchor: TNullable<string>, active: TNullable<string>, roamed?: TNullable<ReadonlyArray<string>>) => void;
}
