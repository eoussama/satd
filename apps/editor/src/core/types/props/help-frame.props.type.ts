import type { THelpTarget } from "../help.type.ts";



/**
 * @description
 * The props of the frame around what the help points at
 */
export interface IHelpFrameProps {

  /**
   * @description
   * Where that is
   */
  readonly target: THelpTarget;
}
