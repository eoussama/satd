import type { TNullable } from "@eoussama/core";
import type { IPalette, ITextDraw } from "@satd/model";



/**
 * @description
 * How places are scaled on one axis: what is at one place goes to another, and what is beside it goes as many times as far from there
 */
export interface IAxisStretch {

  /**
   * @description
   * The place, in canvas units
   */
  readonly from: number;

  /**
   * @description
   * Where it goes, in canvas units
   */
  readonly to: number;

  /**
   * @description
   * How many times as far everything else is from there then
   */
  readonly factor: number;
}

/**
 * @description
 * How places are scaled on both axes. An axis nothing is scaled on is null.
 */
export interface IStretch {

  /**
   * @description
   * Across the screen
   */
  readonly x: TNullable<IAxisStretch>;

  /**
   * @description
   * Down the screen
   */
  readonly y: TNullable<IAxisStretch>;
}

/**
 * @description
 * Scales TextDraws as if they were one picture. The game does not scale all of what it draws, so whoever knows how it is drawn does it better
 * than the numbers alone say.
 *
 * @param textdraws - The TextDraws
 * @param stretch - How they are scaled
 * @returns The TextDraws, in the same order
 */
export type TScaler = (textdraws: ReadonlyArray<ITextDraw>, stretch: Readonly<Record<"x" | "y", IAxisStretch>>) => ReadonlyArray<ITextDraw>;

/**
 * @description
 * What a TextDraw or a group goes by in a document
 */
export interface IIdentity {

  /**
   * @description
   * Its id
   */
  readonly id: string;

  /**
   * @description
   * Its name
   */
  readonly name: string;
}

/**
 * @description
 * What a document has to say to what comes into it
 */
export interface IFollowing {

  /**
   * @description
   * Gives a new TextDraw a name and an id that are free in the document, and keeps them from the next one
   *
   * @param name - What it is called in the prefab
   * @returns What it goes by
   */
  readonly nameTextDraw: (name: string) => IIdentity;

  /**
   * @description
   * Gives a new group a name and an id that are free in the document, and keeps them from the next one
   *
   * @param name - What it is called in the prefab
   * @returns What it goes by
   */
  readonly nameGroup: (name: string) => IIdentity;

  /**
   * @description
   * Scales the TextDraws of the prefab to those of a copy that is larger or smaller. The numbers alone are scaled unless it is given.
   */
  readonly scale?: TScaler;

  /**
   * @description
   * The palettes that go before those of the prefab where something that comes in follows one the document does not have.
   * They come from the prefab alone unless they are given.
   */
  readonly palettes?: ReadonlyArray<IPalette>;
}
