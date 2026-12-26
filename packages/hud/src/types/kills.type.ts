import type { IRectangle } from "@satd/layout";

import type { IColoredText, IPlacedLine } from "./chat.type.ts";
import type { IInterfaceFont } from "./interface-font.type.ts";



/**
 * @description
 * A kill, as the list tells of it
 */
export interface IKill {

  /**
   * @description
   * The name of who killed, in the color of the player
   */
  readonly killer: IColoredText;

  /**
   * @description
   * The name of who was killed, in the color of the player
   */
  readonly victim: IColoredText;
}

/**
 * @description
 * A row of the list of kills where it stands
 */
export interface IKillRow {

  /**
   * @description
   * The name of who killed, which ends beside the picture of the weapon
   */
  readonly killer: IPlacedLine;

  /**
   * @description
   * The name of who was killed, which starts at the other side of it
   */
  readonly victim: IPlacedLine;

  /**
   * @description
   * The rectangle the picture of the weapon stands in, in pixels
   */
  readonly icon: IRectangle;

  /**
   * @description
   * The black square the weapon lies on, which is smaller than the rectangle, in pixels
   */
  readonly square: IRectangle;
}

/**
 * @description
 * Where the list of kills is on a screen, in whole pixels
 */
export interface IKillsLayout {

  /**
   * @description
   * The font the names are written in
   */
  readonly font: IInterfaceFont;

  /**
   * @description
   * The rows that show, the oldest first. The newest is always the fifth, and rows before it are empty while there are fewer kills.
   */
  readonly rows: ReadonlyArray<IKillRow>;
}
