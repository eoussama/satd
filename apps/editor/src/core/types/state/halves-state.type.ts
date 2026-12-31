import type { THalf } from "../../enums/half.enum.ts";



/**
 * @description
 * What is so of the halves of the side panel in this window, apart from how the user left them, which the settings keep:
 * how much height they have to share, and which of them gives way where that is too little for both
 */
export interface IHalvesState {

  /**
   * @description
   * How tall the side panel showed last, in CSS pixels, or 0 while it never did
   */
  height: number;

  /**
   * @description
   * The half that collapses while there is no room for both: the one that was not asked for last
   */
  yielding: THalf;

  /**
   * @description
   * How far down what the halves hold was scrolled as it was last taken away, in CSS pixels, by the name of what scrolls
   */
  tops: ReadonlyMap<string, number>;

  /**
   * @description
   * Take note of how tall the side panel is
   *
   * @param height - Its height, in CSS pixels
   */
  measure: (height: number) => void;

  /**
   * @description
   * Have a half be the one that gives way where there is no room for both
   *
   * @param half - The half
   */
  give: (half: THalf) => void;

  /**
   * @description
   * Take note of how far down something in a half is scrolled as it is taken away with the half
   *
   * @param name - The name of what scrolls
   * @param top - How far down it is scrolled, in CSS pixels
   */
  leave: (name: string, top: number) => void;
}
