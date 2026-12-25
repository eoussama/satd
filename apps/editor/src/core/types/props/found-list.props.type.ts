import type { TNullable } from "@eoussama/core";

import type { IFoundTextDraw } from "../reading.type.ts";



/**
 * @description
 * Props of the FoundList component
 */
export interface IFoundListProps {

  /**
   * @description
   * The TextDraws that were found, in the order the code creates them
   */
  textdraws: ReadonlyArray<IFoundTextDraw>;

  /**
   * @description
   * The id of the one that is picked, or null when none is
   */
  picked: TNullable<string>;

  /**
   * @description
   * Called with the TextDraw that is clicked
   *
   * @param found - The TextDraw
   */
  onPick: (found: IFoundTextDraw) => void;
}
