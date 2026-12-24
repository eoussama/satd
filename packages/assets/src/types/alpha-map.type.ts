import type { TNullable } from "@eoussama/core";



/**
 * @description
 * A font sheet as a renderer keeps it: how opaque each of its pixels is.
 * The glyphs of the game's fonts are in the alpha alone, on a sheet that is white throughout.
 */
export interface IAlphaMap {

  /**
   * @description
   * How many pixels wide the sheet is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall the sheet is
   */
  readonly height: number;

  /**
   * @description
   * The alpha of its pixels row by row from the top left, 1 byte each, exactly as the sheet has it
   */
  readonly alpha: Uint8Array<ArrayBuffer>;

  /**
   * @description
   * Its pixels as red, green, blue and alpha, 4 bytes each, when any of them is not white,
   * since the color of a sheet is multiplied with the color of the text.
   * It is null for a sheet that is white throughout, as those of the stock file are.
   */
  readonly pixels: TNullable<Uint8Array<ArrayBuffer>>;
}
