import type { IGlyphQuad, TFontSheet } from "@satd/fonts";
import type { IButtonCommand, IDisplayList, IFlush, IGlyphCommand, IPreviewCommand, IRectangle, IRectangleCommand, ISpriteCommand, TButton, TCommand, TFlushCause } from "@satd/layout";
import type { TColor } from "@satd/model";

import { EFontSheet } from "@satd/fonts";
import { ECommandKind, ESpriteSource } from "@satd/layout";
import { DEFAULT_TEXTDRAW } from "@satd/model";



/**
 * @description
 * Opaque white, the color that leaves a texture as it is
 */
export const WHITE: TColor = 0xFFFFFFFF;

/**
 * @description
 * A part of a texture that is all of it, with no shift: from one edge to the other, across and down
 */
export const WHOLE: IGlyphQuad = { left: 0, right: 1, top: 0, bottomLeft: 1, bottomRight: 1 };

/**
 * @description
 * Make a rectangle from its four edges
 *
 * @param left - Where its left edge is
 * @param top - Where its top edge is
 * @param right - Where its right edge is
 * @param bottom - Where its bottom edge is
 * @returns The rectangle
 */
export function rectangleOf(left: number, top: number, right: number, bottom: number): IRectangle {
  return { left, top, right, bottom };
}

/**
 * @description
 * Make the command that paints a box
 *
 * @param rectangle - The rectangle of the box
 * @param color - Its color
 * @returns The command
 */
export function boxOf(rectangle: IRectangle, color: TColor): IRectangleCommand {
  return { kind: ECommandKind.RECTANGLE, textdrawId: "box", rectangle, color };
}

/**
 * @description
 * Make the command that paints a glyph
 *
 * @param rectangle - The rectangle of the glyph
 * @param texture - The part of the sheet it is cut from, which is the whole sheet if not given
 * @param color - The color of the text, which is opaque white if not given
 * @param sheet - The sheet, which is font1 if not given
 * @returns The command
 */
export function glyphOf(rectangle: IRectangle, texture: IGlyphQuad = WHOLE, color: TColor = WHITE, sheet: TFontSheet = EFontSheet.FONT1): IGlyphCommand {
  return { kind: ECommandKind.GLYPH, textdrawId: "text", rectangle, sheet, texture, color };
}

/**
 * @description
 * Make the command that paints a sprite of the library test
 *
 * @param rectangle - The rectangle of the sprite
 * @param color - The color it is tinted with, which is opaque white if not given
 * @param texture - The name of its texture, which is picture if not given
 * @returns The command
 */
export function spriteOf(rectangle: IRectangle, color: TColor = WHITE, texture: string = "picture"): ISpriteCommand {
  return { kind: ECommandKind.SPRITE, textdrawId: "sprite", rectangle, name: { library: "test", texture, dictionary: "test", source: ESpriteSource.FILE }, color };
}

/**
 * @description
 * Make the command that paints a model preview
 *
 * @param rectangle - The rectangle of the preview
 * @param color - The color it is tinted with, which is opaque white if not given
 * @param textdrawId - The id of its TextDraw, which is preview if not given
 * @returns The command
 */
export function previewOf(rectangle: IRectangle, color: TColor = WHITE, textdrawId: string = "preview"): IPreviewCommand {
  return { kind: ECommandKind.PREVIEW, textdrawId, rectangle, preview: DEFAULT_TEXTDRAW.preview, backgroundColor: 0x00000000, color };
}

/**
 * @description
 * Make the command that paints a button
 *
 * @param rectangle - The rectangle of the button
 * @param button - The button
 * @param color - Its color, which is opaque white if not given
 * @returns The command
 */
export function buttonOf(rectangle: IRectangle, button: TButton, color: TColor = WHITE): IButtonCommand {
  return { kind: ECommandKind.BUTTON, textdrawId: "text", rectangle, button, color };
}

/**
 * @description
 * Make one time the game empties its font buffer
 *
 * @param cause - What made the game empty the buffer
 * @param start - The place in the list of the first command it paints
 * @param end - The place in the list right after the last command it paints, which is the start if not given
 * @returns The flush
 */
export function flushOf(cause: TFlushCause, start: number, end: number = start): IFlush {
  return { cause, start, end };
}

/**
 * @description
 * Make a display list from its commands, with the times the font buffer is emptied
 *
 * @param commands - The commands, in the order they are painted
 * @param flushes - Each time the game empties its font buffer, which is never if not given
 * @returns The display list
 */
export function listOf(commands: ReadonlyArray<TCommand>, flushes: ReadonlyArray<IFlush> = []): IDisplayList {
  return { commands, flushes, textdraws: [] };
}
