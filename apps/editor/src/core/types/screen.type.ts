import type { ISize } from "@satd/viewport";



/**
 * @description
 * The screens of one shape the editor offers to lay the game's screen out at
 */
export interface IScreenGroup {

  /**
   * @description
   * The shape the screens share, as people call it, such as "16:9"
   */
  readonly shape: string;

  /**
   * @description
   * The screens of that shape, from the smallest to the largest, each in pixels
   */
  readonly screens: ReadonlyArray<ISize>;
}
