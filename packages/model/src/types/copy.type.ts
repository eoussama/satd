import type { TNamedColors } from "./palette.type.ts";
import type { TSettingValues } from "./setting.type.ts";
import type { IVector2 } from "./vector.type.ts";



/**
 * @description
 * What makes a group a copy of a prefab: which prefab it is of and in which version, and what of the group as a whole is its own.
 * Each TextDraw and each group in it says by itself which part of the prefab it is, and each TextDraw what of it is its own.
 * All that is drawn is in the document as it is anywhere else: a copy needs its prefab only to follow it.
 */
export interface ICopy {

  /**
   * @description
   * The id of the prefab
   */
  readonly prefab: string;

  /**
   * @description
   * What the prefab was called when the copy was last brought to it, for wherever it is not
   */
  readonly name: string;

  /**
   * @description
   * The version of the prefab the copy is as, in milliseconds since the first of January 1970: when that version was made
   */
  readonly version: number;

  /**
   * @description
   * Where the corner of the prefab is on this screen, in canvas units, each held in 32 bits
   */
  readonly place: IVector2;

  /**
   * @description
   * How many times as large as the prefab the copy is on each axis, each held in 32 bits
   */
  readonly scale: IVector2;

  /**
   * @description
   * The parts of the prefab that were taken out of the copy
   */
  readonly without: ReadonlyArray<string>;

  /**
   * @description
   * Whether what is in the copy was put in another order than the prefab has, or into other groups
   */
  readonly isArranged: boolean;

  /**
   * @description
   * What it was given for the settings of the prefab, each by the id of the setting. It keeps those whatever the prefab has them as.
   * One the prefab has no setting for does nothing, and is there again once that has the setting back.
   * It is left out for a copy that has all of them from the prefab.
   */
  readonly values?: TSettingValues;

  /**
   * @description
   * Which of the colors among them follow a color of a palette of the document. It is left out where none does.
   */
  readonly named?: TNamedColors<string>;
}
