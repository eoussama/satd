import type { TShared } from "../../properties/mixed.helper.ts";
import type { INumberLimits } from "../number.type.ts";



/**
 * @description
 * Props of the NumberField component
 */
export interface INumberFieldProps extends INumberLimits {

  /**
   * @description
   * What the field is called beside the number, in a letter or two, which is also the handle the number is scrubbed by
   */
  label: string;

  /**
   * @description
   * What the field is called in full, for its tooltip and for whoever does not see what it stands beside
   */
  title: string;

  /**
   * @description
   * What the number is for, in a sentence, said under the title in the tooltip. Nothing unless given.
   */
  hint?: string;

  /**
   * @description
   * The number the field shows, or the mark that the things it edits do not share one
   */
  value: TShared<number>;

  /**
   * @description
   * Listens for the number while something else changes it many times a second, which is written in the field as it comes,
   * without the field rendering. The value is to be the number it was left with once that is over. Nothing is listened for unless given.
   *
   * @param show - Shows a number in the field, or that the things it edits do not share one
   * @returns Stops the listening
   */
  follow?: (show: (value: TShared<number>) => void) => () => void;

  /**
   * @description
   * How much an arrow key, a notch of the wheel or a pixel of a scrub adds to the number
   */
  step: number;

  /**
   * @description
   * Called with the number that was typed, within the limits, on Enter and when the field is left
   *
   * @param value - The number to set
   */
  onSet: (value: number) => void;

  /**
   * @description
   * Called to add to the number, for an arrow key or a notch of the wheel
   *
   * @param delta - How much to add, which is below zero to take away
   * @param burst - What tells the steps that belong together: the repeats of a held key, and the steps that follow one another within a moment
   */
  onStep: (delta: number, burst: string) => void;

  /**
   * @description
   * Called when a scrub of the label begins: a change made little by little, that one undo is to take back
   */
  onScrubStart: () => void;

  /**
   * @description
   * Called as a scrub moves on
   *
   * @param delta - How much the scrub has added since it began, which is below zero when it has taken away
   */
  onScrub: (delta: number) => void;

  /**
   * @description
   * Called when a scrub ends
   *
   * @param keep - Whether what it changed is kept, which it is not when Escape ends it or the pointer is taken away
   */
  onScrubEnd: (keep: boolean) => void;
}
