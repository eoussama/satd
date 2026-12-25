import type { TNullable } from "@eoussama/core";

import type { TCommand } from "./command.type.ts";
import type { IFlush } from "./flush.type.ts";
import type { IRectangle } from "./rectangle.type.ts";



/**
 * @description
 * What the game makes of one TextDraw of a screen, besides what it paints for it
 */
export interface IDrawnTextDraw {

  /**
   * @description
   * The id of the TextDraw
   */
  readonly id: string;

  /**
   * @description
   * Where a click on it lands, or null when it is not selectable or the client stores no area for it
   */
  readonly clickArea: TNullable<IRectangle>;

  /**
   * @description
   * Whether it is a sprite or a model preview the client has no texture slot left for.
   * The client then draws no picture. It hands the text of the TextDraw to the game's font code, as text to print
   * in a font that has no sheet and no widths: the game reads both in the memory next to those of its own fonts.
   * Every width it reads there is 0 until a window has broken in the game, and the list is what the game paints
   * until then: the box of the TextDraw if it uses one, as high as the lines its text breaks into,
   * and the buttons of its text. None of its glyphs is listed, since a glyph that is 0 wide shows nothing.
   * Its text goes through the font buffer like any other, as text of a sheet of its own, and each time the buffer
   * is emptied for it or of it is told. Its click area is the one the client stores for text.
   * Once a window has broken, what the game reads there cannot be told: its glyphs then show parts
   * of the picture of a button, and its lines can break elsewhere.
   */
  readonly slotless: boolean;
}

/**
 * @description
 * What the game paints for the TextDraws of a screen, in the order it paints it.
 * It is plain data: whatever paints it needs to know nothing of TextDraws.
 */
export interface IDisplayList {

  /**
   * @description
   * The things to paint, from the first the game paints to the last. Each one lies over the ones before it.
   */
  readonly commands: ReadonlyArray<TCommand>;

  /**
   * @description
   * Each time the game empties its font buffer, in order, with the commands it paints then.
   * The commands in none of them are the boxes, the sprites and the model previews, which are painted at once.
   * The times it empties the buffer of the text of a sprite or of a model preview without a texture slot
   * are among them. None of the glyphs of such a text is listed, so the buffer can be emptied of commands
   * that paint nothing, or of none at all: the game switches the blending by the alpha of a color on all the same.
   */
  readonly flushes: ReadonlyArray<IFlush>;

  /**
   * @description
   * The TextDraws of the screen in the order the game draws them, the one with the lowest id first
   */
  readonly textdraws: ReadonlyArray<IDrawnTextDraw>;
}
