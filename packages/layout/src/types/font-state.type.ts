import type { TNullable } from "@eoussama/core";
import type { IFontData, IFontSource } from "@satd/fonts";
import type { IVector2, TAlignment, TColor } from "@satd/model";

import type { TKeyNames } from "./key-names.type.ts";
import type { TPrintSheet } from "./print-sheet.type.ts";
import type { IScreen } from "./screen.type.ts";



/**
 * @description
 * The state the game's font code is in when it prints the text of a TextDraw:
 * what the client sets from the TextDraw before it has the game print its text, and what the font code reads besides.
 * The names are those of a TextDraw. The game calls the box a background, the outline an edge,
 * and the color of the shadow and the outline a drop color.
 */
export interface IFontState {

  /**
   * @description
   * The screen the text is printed on
   */
  readonly screen: IScreen;

  /**
   * @description
   * The widths of the glyphs
   */
  readonly data: IFontData;

  /**
   * @description
   * The name of the key to show for each action a key token can name
   */
  readonly keyNames: TKeyNames;

  /**
   * @description
   * Where the font takes its glyphs from: its sheet, its width table, and whether it reads them through the remap.
   * It is null for font 4 and font 5, which the client prints the text of a sprite or of a model preview in
   * when it holds no texture slot for it: the game has neither a sheet nor a width table for them.
   */
  readonly source: TNullable<IFontSource>;

  /**
   * @description
   * What the font code tells the text of the font from other text by, in its font buffer:
   * the sheet of the font, or the font itself where the game has no sheet for it
   */
  readonly sheet: TPrintSheet;

  /**
   * @description
   * The scale of the glyphs, across and down, in pixels
   */
  readonly scale: IVector2;

  /**
   * @description
   * The color the text starts in
   */
  readonly color: TColor;

  /**
   * @description
   * The side the text is aligned to
   */
  readonly alignment: TAlignment;

  /**
   * @description
   * The edge the lines of text aligned to the left wrap at, in pixels from the left of the screen
   */
  readonly wrapEdge: number;

  /**
   * @description
   * The width the lines of centered text may have, in pixels
   */
  readonly centerSize: number;

  /**
   * @description
   * Whether a box is drawn behind the text
   */
  readonly useBox: boolean;

  /**
   * @description
   * The color of the box
   */
  readonly boxColor: TColor;

  /**
   * @description
   * Whether each glyph moves the pen by its own width, rather than all of them by the same
   */
  readonly proportional: boolean;

  /**
   * @description
   * The color of the shadow and of the outline
   */
  readonly backgroundColor: TColor;

  /**
   * @description
   * The size of the shadow, as the signed number the game reads it as.
   * It is 0 when the text has an outline, which takes its place.
   */
  readonly shadow: number;

  /**
   * @description
   * The size of the outline, as the signed number the game reads it as
   */
  readonly outline: number;
}
