import type { IHudImage } from "../hud.type.ts";



/**
 * @description
 * The state of the pictures of what the game and SA-MP show over the screen
 */
export interface IHudState {

  /**
   * @description
   * The pictures of the parts that show, in the order they are drawn. There are none while nothing shows,
   * and for the moment it takes to paint them.
   */
  images: ReadonlyArray<IHudImage>;

  /**
   * @description
   * Take the pictures that show from now on. The same pictures as before change nothing.
   *
   * @param images - The pictures
   */
  show: (images: ReadonlyArray<IHudImage>) => void;
}
