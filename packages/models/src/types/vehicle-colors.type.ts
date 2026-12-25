import type { IColorChannels } from "@satd/model";

import type { ILineProblem } from "./line-problem.type.ts";



/**
 * @description
 * The colors the game picks from for the vehicles of one model
 */
export interface IVehicleColorList {

  /**
   * @description
   * The name of the model, which the game compares without regard to the case of the letters a to z
   */
  readonly modelName: string;

  /**
   * @description
   * The entries of the list, 8 at most, each as four numbers of colors in four bytes:
   * the first color, the second, the third and the fourth.
   * A model whose line gives two colors an entry has 0 for the other two.
   */
  readonly entries: ReadonlyArray<Uint8Array>;
}

/**
 * @description
 * What the game's file of vehicle colors holds: the table of colors, and for each model the colors it comes in
 */
export interface IVehicleColors {

  /**
   * @description
   * The table of colors, in the order of the file: a color number is a place in it.
   * Every color is opaque.
   */
  readonly colors: ReadonlyArray<IColorChannels>;

  /**
   * @description
   * The list of each model, in the order of the file. The game goes by the last of two lists of one model.
   */
  readonly models: ReadonlyArray<IVehicleColorList>;

  /**
   * @description
   * What is wrong with lines of the file, each of which gave less than it should
   */
  readonly problems: ReadonlyArray<ILineProblem>;
}
