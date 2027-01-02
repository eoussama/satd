import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { IArea } from "./picture.type.ts";



/**
 * @description
 * Something that is wrong with a screen, or good to know of it
 */
export interface IFinding {

  /**
   * @description
   * How much it matters: an error is not shown as it is written or not taken by the server, a warning looks wrong, and a note is for whoever decides
   */
  readonly severity: "error" | "note" | "warning";

  /**
   * @description
   * What the TextDraw is called that it is about, or null where it is about the text or the whole screen
   */
  readonly name: TNullable<string>;

  /**
   * @description
   * What it is, in a sentence
   */
  readonly message: string;
}

/**
 * @description
 * Where a TextDraw is on the canvas, in its units
 */
export interface IPlaced {

  /**
   * @description
   * The TextDraw
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * What its letters take, or null where it has none
   */
  readonly letters: TNullable<IArea>;

  /**
   * @description
   * Whether it says something and nothing of that is drawn, for it is off the screen
   */
  readonly isLost: boolean;

  /**
   * @description
   * What it fills with a color: its box, or the whole of a white picture. Null where it fills nothing.
   */
  readonly surface: TNullable<IArea>;

  /**
   * @description
   * The color it fills that with
   */
  readonly fill: number;

  /**
   * @description
   * What shows of it in all, or null where nothing does
   */
  readonly bounds: TNullable<IArea>;

  /**
   * @description
   * What a player can click of it, or null where nobody can
   */
  readonly clickable: TNullable<IArea>;
}

/**
 * @description
 * What something is laid on: a TextDraw that fills a rectangle, or a panel or a button that comes ready-made
 */
export interface ISurface {

  /**
   * @description
   * What it is called
   */
  readonly name: string;

  /**
   * @description
   * Where it is
   */
  readonly area: IArea;

  /**
   * @description
   * What it is filled with
   */
  readonly fill: number;

  /**
   * @description
   * The TextDraws it is made of, by their ids
   */
  readonly parts: ReadonlySet<string>;

  /**
   * @description
   * Where the first of them stands in the order of drawing
   */
  readonly order: number;
}
