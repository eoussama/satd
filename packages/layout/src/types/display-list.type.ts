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
   * in a font that has no sheet and no widths: the game reads both in the memory next to those of its own fonts,
   * and what it draws cannot be told. Nothing is painted for such a TextDraw here, and what can be told is kept:
   * the font buffer is emptied before its text is written, as it is for text of another sheet,
   * and its click area is the one the client stores for text.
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
   */
  readonly flushes: ReadonlyArray<IFlush>;

  /**
   * @description
   * The TextDraws of the screen in the order the game draws them, the one with the lowest id first
   */
  readonly textdraws: ReadonlyArray<IDrawnTextDraw>;
}
