import type { TNullable } from "@eoussama/core";
import type { IRectangle } from "@satd/layout";

import type { IHudText } from "./text.type.ts";



/**
 * @description
 * Where the weapon in hand is shown on a screen
 */
export interface IWeaponLayout {

  /**
   * @description
   * The rectangle its picture is stretched over, in pixels
   */
  readonly icon: IRectangle;

  /**
   * @description
   * Its ammunition, which lies over the lower part of the picture, or null for a weapon that shows none
   */
  readonly ammunition: TNullable<IHudText>;
}
