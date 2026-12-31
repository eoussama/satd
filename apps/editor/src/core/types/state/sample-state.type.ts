import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { IColorGoal } from "../sample.type.ts";



/**
 * @description
 * The state of the color picker while it is taken up, besides where the pointer is
 */
export interface ISampleState {

  /**
   * @description
   * What a color is taken for, or null for what is selected. It is forgotten as the tool is put down, and as something else is selected.
   */
  goal: TNullable<IColorGoal>;

  /**
   * @description
   * Where a finger or a pen that is down points, in CSS pixels from the corner of the stage, or null while none is
   */
  finger: TNullable<IPoint>;

  /**
   * @description
   * Take what a color is taken for
   *
   * @param goal - What it is for, or null for what is selected
   */
  aim: (goal: TNullable<IColorGoal>) => void;

  /**
   * @description
   * Take where a finger or a pen points
   *
   * @param finger - The place, or null once it is lifted
   */
  touch: (finger: TNullable<IPoint>) => void;
}
