import type { TFontSheet } from "@satd/fonts";

import type { IButtonCommand, IGlyphCommand, IHeldPrint, TCommand, TPrintSheet } from "../types/index.ts";

import { EFontSheet } from "@satd/fonts";

import { GLYPH_BATCH_SIZE } from "../consts/index.ts";
import { ECommandKind } from "../enums/index.ts";



/**
 * @description
 * Check if what a print is cut from is one of the two font sheets, which every glyph of a display list comes from
 *
 * @param sheet - What the print is cut from
 * @returns True if it is a font sheet, false if it is the font of a text the game has no sheet for
 */
function isFontSheet(sheet: TPrintSheet): sheet is TFontSheet {
  return sheet === EFontSheet.FONT1 || sheet === EFontSheet.FONT2;
}

/**
 * @description
 * List what a print draws in the order the game reaches it: its glyphs from left to right,
 * with each of its buttons after the glyphs that stand before it.
 * A print that is cut from no sheet has no glyph to list, and its buttons are listed like any other.
 *
 * @param held - The print, as the font buffer holds it
 * @returns A command for each glyph and each button, in the order the game goes through them
 */
function toReached(held: IHeldPrint): Array<IGlyphCommand | IButtonCommand> {
  const { textdrawId, sheet, print } = held;
  const glyphs = isFontSheet(sheet)
    ? print.glyphs.map((glyph): IGlyphCommand => {
        return { kind: ECommandKind.GLYPH, textdrawId, rectangle: glyph.rectangle, sheet, texture: glyph.texture, color: glyph.color };
      })
    : [];
  const buttons = print.buttons.map((button): IButtonCommand => {
    return { kind: ECommandKind.BUTTON, textdrawId, rectangle: button.rectangle, button: button.button, color: button.color };
  });
  const stops = [0, ...print.buttons.map(button => button.glyphsBefore), glyphs.length];

  return stops.slice(1).flatMap((stop, index) => [...glyphs.slice(stops[index], stop), ...buttons.slice(index, index + 1)]);
}

/**
 * @description
 * List what the game paints when it empties its font buffer, in the order it paints it.
 * It goes through the prints in the order they were written, and through each of them from left to right.
 * It paints the picture of a button the moment it reaches it. It only gathers the glyphs, and paints them together
 * each time it has gathered 384 of them, and once more when it has gone through the whole buffer.
 * So a button lies under every glyph the buffer held with it, those that stand before it included,
 * but for the glyphs the game had already painted when it reached the button.
 * The prints of a sprite or of a model preview without a texture slot are cut from no sheet. Their glyphs are 0 wide
 * and none is listed, though the game gathers them like any other, and sets the linear filter when it paints them.
 * That changes nothing in the order of what is listed. It leaves one thing untold: a button the game reaches
 * after 384 such glyphs, in the text that is left when the frame ends, is drawn with that filter,
 * where nothing in the list before it says so.
 * See "The font buffer" in docs/rendering/order.md and "Buttons" in docs/rendering/tokens.md.
 *
 * @param prints - The prints the font buffer holds, in the order the game wrote them
 * @returns A command for each glyph and each button they draw, in the order the game paints them
 */
export function paintPrints(prints: ReadonlyArray<IHeldPrint>): Array<TCommand> {
  const painted: Array<TCommand> = [];
  let gathered: Array<IGlyphCommand> = [];

  for (const command of prints.flatMap(toReached)) {
    if (command.kind === ECommandKind.BUTTON) {
      painted.push(command);
    }
    else {
      gathered.push(command);
    }

    if (gathered.length === GLYPH_BATCH_SIZE) {
      painted.push(...gathered);
      gathered = [];
    }
  }

  return [...painted, ...gathered];
}
