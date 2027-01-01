import type { TPieceSetting } from "@satd/model";

import type { TPawnArgument } from "../enums/index.ts";



/**
 * @description
 * A color that has a name, which code can write with a #define line in place of its number
 */
export interface IPawnDefine {

  /**
   * @description
   * What the arguments that are written with the color call it by. It is in no code, and no two colors have the same.
   */
  readonly key: string;

  /**
   * @description
   * What the color is called, such as gold. Its #define line is named after it: TD_COLOR_GOLD.
   */
  readonly name: string;

  /**
   * @description
   * The color, as 0xRRGGBBAA
   */
  readonly value: number;

  /**
   * @description
   * What the color belongs to, such as Los Santos. The comment over its #define line says it, and so does the name where colors of two of them are called the same.
   */
  readonly heading: string;

  /**
   * @description
   * The name the script the TextDraws were read from defines the color by, left out for one that is of no script.
   * What is written as that script has it can go by the name as well, and means this very color with it.
   */
  readonly origin?: string;
}

/**
 * @description
 * What an argument is written with in place of its number
 */
export interface IPawnNamed {

  /**
   * @description
   * The key of the color
   */
  readonly define: string;

  /**
   * @description
   * The alpha the argument has in place of that of the color, from 0 to 255, or nothing where it has that of the color
   */
  readonly alpha?: number;
}

/**
 * @description
 * What the arguments of one TextDraw are written with
 */
export type TPawnNamed = Readonly<Partial<Record<TPawnArgument, IPawnNamed>>>;

/**
 * @description
 * What the colors something ready-made is set to are written with, by the settings
 */
export type TPawnSetColors = Readonly<Partial<Record<TPieceSetting, IPawnNamed>>>;
