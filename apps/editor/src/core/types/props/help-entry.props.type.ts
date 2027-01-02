import type { IHelpEntry } from "../help.type.ts";



/**
 * @description
 * The props of what shows something the help has to read
 */
export interface IHelpEntryProps {

  /**
   * @description
   * What it is
   */
  readonly entry: IHelpEntry;
}
