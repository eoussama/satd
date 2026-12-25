import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { IDisplayList, IPreviewCommand, TLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { ISize } from "@satd/viewport";



/**
 * @description
 * A document as the game lays it out on a screen: where it puts each TextDraw, and what it paints for those that are shown.
 * Everything in it is in the pixels of that screen, which are the units of the world.
 * It is made anew whenever the TextDraws, what is hidden, the widths of the glyphs or the screen change, and never changed in place.
 */
export interface IScreenLayout {

  /**
   * @description
   * The widths of the glyphs it was laid out with: the user's own, or the ones that stand in for them
   */
  readonly data: IFontData;

  /**
   * @description
   * The screen it was laid out on, in pixels
   */
  readonly screen: ISize;

  /**
   * @description
   * What the game paints for the TextDraws that are shown, in the order it paints it, with what it makes of each.
   * A TextDraw that is hidden in the editor is not among them: the game is shown the others alone.
   * It is put together the first time it is read, which a drag that is shown in outline never does.
   */
  readonly list: IDisplayList;

  /**
   * @description
   * What the game paints for each model preview that is shown and holds a texture slot, in the order of the display list
   */
  readonly previews: ReadonlyArray<IPreviewCommand>;

  /**
   * @description
   * Where the game puts each TextDraw of the document, by its id. One that is shown is laid out in its turn among the others.
   * One that is hidden is laid out by itself, which is where it would be if it were shown.
   * It is null for a TextDraw the client creates nothing for: one whose text is 800 bytes or more.
   */
  readonly layouts: ReadonlyMap<string, TNullable<TLayout>>;

  /**
   * @description
   * The ids of the sprites and the model previews the client has no texture slot left for, which the game draws as text
   */
  readonly slotless: ReadonlySet<string>;

  /**
   * @description
   * How many texture slots the screen takes: one for each sprite and each model preview that is shown and holds one
   */
  readonly slots: number;
}

/**
 * @description
 * What lays a document out on a screen, and keeps what it worked out from one time to the next
 */
export interface ILayouter {

  /**
   * @description
   * Lay a document out on a screen
   *
   * @param textdraws - The TextDraws of the document, in the order a script creates them
   * @param hidden - The ids of the TextDraws that are hidden in the editor
   * @param data - The widths of the glyphs
   * @param screen - The screen, in pixels
   * @returns The layout of the document on the screen
   */
  readonly layout: (textdraws: ReadonlyArray<ITextDraw>, hidden: ReadonlySet<string>, data: IFontData, screen: ISize) => IScreenLayout;
}
