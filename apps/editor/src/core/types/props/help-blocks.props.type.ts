import type { THelpBlock } from "../help.type.ts";



/**
 * @description
 * The props of what is on a page of the help
 */
export interface IHelpBlocksProps {

  /**
   * @description
   * What is on it, from the top
   */
  readonly blocks: ReadonlyArray<THelpBlock>;
}
