import type { IFontData } from "@satd/fonts";
import type { ITextDraw } from "@satd/model";
import type { ISize } from "@satd/viewport";

import type { IScreenLayout } from "../core/types/layout.type.ts";

import { APPROXIMATE_FONT_DATA } from "@satd/fonts";

import { createLayouter } from "../core/layout/layouter.helper.ts";



/**
 * @description
 * What a test lays TextDraws out with. Whatever is left out is what the editor starts with:
 * a screen of 1920 by 1080, nothing hidden, and the widths that stand in for the game's.
 */
export interface ILayoutInit {

  /**
   * @description
   * The screen to lay them out on, in pixels
   */
  readonly screen?: ISize;

  /**
   * @description
   * The ids of the TextDraws that are hidden in the editor
   */
  readonly hidden?: Iterable<string>;

  /**
   * @description
   * The widths of the glyphs
   */
  readonly data?: IFontData;
}

/**
 * @description
 * Lay TextDraws out on a screen for a test, the way the editor lays out the document being edited
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @param init - The screen, what is hidden and the widths, where they differ from what the editor starts with
 * @returns The layout of the TextDraws
 */
export function layOut(textdraws: ReadonlyArray<ITextDraw> = [], init: ILayoutInit = {}): IScreenLayout {
  const { screen = { width: 1920, height: 1080 }, hidden = [], data = APPROXIMATE_FONT_DATA } = init;

  return createLayouter().layout(textdraws, new Set(hidden), data, screen);
}
